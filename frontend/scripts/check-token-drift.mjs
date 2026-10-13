import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { transformWithEsbuild } from 'vite';

const GENERATED_FILES = ['src/generated/tokens.css', 'src/generated/tokens.ts'];
const SOURCE_ROOT = 'src';
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.css']);
const IGNORED_DIRECTORIES = new Set(['generated']);

/** 自定义排版工具类的定义处（.text-token-*） */
const TYPOGRAPHY_UTILITIES_FILE = 'src/styles/utilities-typography.css';
/** 类名合并入口（cn = twMerge(clsx(...))） */
const CLASS_MERGE_MODULE = 'src/lib/utils.ts';
/** 临时产物目录：放在 node_modules 下，node 才能解析到 clsx / tailwind-merge */
const GUARD_CACHE_DIR = join('node_modules', '.cache');

const STYLE_GUARDRAIL_RULES = [
  {
    id: 'duration-magic',
    pattern: /\bduration-(200|300|500)\b/,
    message: '禁止使用 duration-200/300/500，请改用 motion-duration-*',
  },
  {
    id: 'shadow-tailwind-default',
    pattern: /(?<!drop-)\bshadow-(sm|md|lg|xl)\b/,
    message: '禁止使用默认 shadow-*，请改用 token 阴影变量',
  },
  {
    id: 'rounded-tailwind-default',
    pattern: /\brounded-(sm|md|lg|xl|2xl)\b/,
    message: '禁止使用默认 rounded-*，请改用 var(--radius-*)',
  },
  {
    id: 'ease-literal',
    pattern: /ease:\s*['"]easeOut['"]/,
    message: "禁止使用 easeOut 字面量，请改用中心配置 easing",
  },
  {
    id: 'shadow-literal',
    pattern: /shadow-\[[^\]]*(hsl\(|color-mix\()/,
    message: '禁止使用阴影字面量，请改用 token 阴影变量',
  },
  {
    // 本项目最容易复发的「静默」样式 bug：把 shadcn 的底色 token 当作前景色用。
    //
    // 背景：--primary / --secondary / --accent / --muted 在本项目里都是**浅色底纹**
    // （--primary = hsl(32 43% 88%) = #EDE1D3，与 --brand-primary 同值），用来铺
    // bg-primary/10 这类淡色块。但 `text-primary` 会解析成同一个浅色，压在卡片底
    // #FAF7F4 上对比度只有约 **1.2:1**——肉眼等于看不见，而浏览器会静默接受这个
    // 声明，类型检查、构建产物、单元测试全都不报错。2026-10-10 全站扫出 27 处。
    //
    // 负向先行说明：
    //   (?<![\w-])   —— 排除 `--text-primary` / `var(--text-primary)` 这类变量名；
    //   (?<!\[['"])  —— 排除 `TOKENS.light['text-primary']` 这类取键写法；
    //   (?![\w-])    —— 排除 `text-primary-foreground`（那才是正确的前景用法）。
    // `text-background` 刻意不在拦截范围内：它是「文字压在反色底（bg-foreground）上」
    // 的既定写法，目前只在 gooey-input 使用。
    id: 'tint-token-as-foreground',
    pattern: /(?<![\w-])(?<!\[['"])text-(primary|secondary|accent|muted|card|popover)(?![\w-])/,
    message:
      '禁止把底色 token 当前景色（--primary/--secondary/--accent/--muted 是浅色底纹，对比度约 1.2:1）。文字请用 var(--text-primary|secondary|tertiary|brand)',
  },
  {
    // 同一个「静默低对比度」家族的第二个坑：对已经是次级色的 --muted-foreground（#746358，
    // 对卡片底 5.44:1）再加透明度修饰，会把对比度压到 AA 线以下：
    //   /85 → 3.96:1   /80 → 3.58:1   /70 → 2.95:1   /60 → 2.46:1
    // 90% 及以上仍能保持 ~4.6:1，所以只拦 0–89 与 100（全透明）。
    id: 'muted-foreground-opacity',
    pattern: /(?<![\w-])text-muted-foreground\/(?:[1-8]\d|[1-9]|100)(?!\d)/,
    message:
      '禁止给 text-muted-foreground 叠加低于 90% 的透明度（会掉到 AA 以下）。需要更弱请直接用 --text-tertiary，需要更浅请调整 token 本身',
  },
  {
    // 第三个「静默低对比度」坑：把**填充色**当文字/图标色。这些 token 是拿来铺背景的
    // （热力图格、风险 chip 底色、品牌弱背景），对卡片底 #FBF9F4 的对比度是：
    //   --severity-low  #7FBE9F → 2.04:1
    //   --severity-mid  #B8860B → 3.09:1
    //   --brand-primary #EDE1D3 → 1.22:1
    // 三者都远低于 AA。文字请改用配套的墨色：--severity-*-ink / --text-brand。
    // 同时覆盖 CSS 的 `color: var(...)` 写法；负向先行 `(?<![\w\-\[])` 用来排除
    // Tailwind 任意值语法 `border-[color:...]` / `bg-[color:...]`（那是边框/底色，
    // 不是文字色），以及 `--button-glow-color:var(...)` 这类自定义属性。
    id: 'fill-token-as-text',
    pattern:
      /(?<![\w\-\[])(?:text-\[color:var\(--(?:severity-(?:low|mid|high)|brand-primary)\)\]|color:\s*'?var\(--(?:severity-(?:low|mid|high)|brand-primary)\)'?)/,
    message:
      '禁止把填充/底纹 token 当文字色（--severity-low 2.04:1、--severity-mid 3.09:1、--brand-primary 1.22:1）。文字请用墨色 token：var(--severity-*-ink) / var(--text-brand)',
  },
];

/**
 * 字体相关历史代码白名单（按文件计数上限）。
 * 说明：
 * 1) 当前仓库已有部分历史 text-* 尺寸类，短期内无法一次性迁移；
 * 2) 采用“按文件匹配次数封顶”可阻止新增硬编码，同时避免一次性改动导致大量误报；
 * 3) 若确有必要新增，必须显式更新白名单并在评审中说明原因。
 */
const LEGACY_TYPOGRAPHY_WHITELIST = {
  'tailwind-font-size-scale': {
    'src/components/ErrorBoundary.tsx': 2,
    'src/components/analytics/AnalyticsFilters.tsx': 2,
    'src/components/analytics/BaseChart.tsx': 1,
    'src/components/analytics/EmotionHeatmap.tsx': 1,
    'src/components/analytics/EmotionHeatmapMiniCard.tsx': 2,
    'src/components/analytics/HeatmapLegend.tsx': 1,
    'src/components/analytics/TrendLineChart.tsx': 1,
    'src/components/assessment/AssessmentInfoBadges.tsx': 1,
    'src/components/common/ActionCard.tsx': 1,
    'src/components/common/EmptyState.tsx': 2,
    'src/components/common/GlassCard.tsx': 1,
    'src/components/common/InfoItem.tsx': 1,
    'src/components/common/LoadingState.tsx': 1,
    'src/components/common/PageHeader.tsx': 1,
    'src/components/common/TooltipBox.tsx': 2,
    'src/components/ui/card.tsx': 1,
    'src/components/ui/dialog.tsx': 1,
    'src/components/ui/dropdown-menu.tsx': 5,
    'src/components/ui/input.tsx': 1,
    'src/components/ui/label.tsx': 1,
    'src/components/ui/select.tsx': 4,
    'src/pages/admin/AdminPage.tsx': 7,
    'src/pages/admin/DesignSystemPreviewPage.tsx': 30,
    'src/pages/analytics/AnalyticsPage.tsx': 2,
    'src/pages/assessment/AssessmentListPage.tsx': 1,
    'src/pages/assessment/AssessmentResultPage.tsx': 10,
    'src/pages/assessment/AssessmentTestPage.tsx': 5,
    'src/pages/auth/AuthPage.tsx': 6,
    'src/pages/profile/ProfilePage.tsx': 4,
    'src/pages/teacher/TeacherPage.tsx': 4,
  },
  'tailwind-font-size-arbitrary-px': {
    'src/components/analytics/EmotionHeatmap.tsx': 2,
    'src/components/analytics/EmotionHeatmapMiniCard.tsx': 3,
    'src/components/analytics/HeatmapLegend.tsx': 1,
    'src/components/assessment/AssessmentCard.tsx': 1,
    'src/components/common/InfoItem.tsx': 1,
    'src/components/common/StatCard.tsx': 3,
    'src/components/layout/Header.tsx': 1,
    'src/components/ui/dropdown-menu.tsx': 1,
    'src/components/ui/input.tsx': 1,
    'src/components/ui/textarea.tsx': 1,
    'src/pages/admin/DesignSystemPreviewPage.tsx': 8,
    'src/pages/profile/ProfilePage.tsx': 2,
  },
  'font-size-px-literal': {},
  'tailwind-font-size-arbitrary-var': {
    // 聊天内容排版：这三处的字号刻意跟随 --font-size-chat-message（与消息正文同级），
    // 而不是页面级标题。改用 .text-token-title-* 会让它们脱离聊天上下文的字号语义，
    // 因此保留原写法并在此显式登记。
    'src/components/chat/MarkdownRenderer.tsx': 1,
    'src/components/chat/WelcomeScreen.tsx': 1,
    'src/components/ui/Typography.tsx': 1,
  },
};

/**
 * 样式规则历史遗留基线（按文件计数封顶，与 LEGACY_TYPOGRAPHY_WHITELIST 同一套机制）。
 * 说明：
 * 1) 这些命中来自设计系统迁移之前的历史代码，一次性全量替换会波及 card / dialog /
 *    select / dropdown-menu / tooltip 等 UI 基础组件的视觉表现（例如 Tailwind 的
 *    rounded-lg 是 8px，而 var(--radius-lg) 是 16px），属于独立的设计系统迁移任务，
 *    不应与功能修复混在同一批改动中；
 * 2) 采用「按文件计数封顶」而非行号，避免行号漂移导致的误报；
 * 3) 可阻止新增违规：任何超出基线的新命中都会让检查失败；
 * 4) 迁移过程中请逐步下调这些数字，归零后即可移除对应条目。
 */
const LEGACY_STYLE_WHITELIST = {
  'shadow-tailwind-default': {
    'src/components/common/ActionBar.module.css': 1,
    'src/components/common/GlassCard.tsx': 1,
    'src/components/common/TooltipBox.tsx': 1,
    'src/components/layout/MainLayout.tsx': 1,
    'src/components/ui/card.tsx': 1,
    'src/components/ui/dialog.tsx': 1,
    'src/components/ui/dropdown-menu.tsx': 2,
    'src/components/ui/gooey-input.tsx': 1,
    'src/components/ui/select.tsx': 2,
    'src/components/ui/shiny-button.tsx': 1,
    'src/components/ui/switch.tsx': 1,
    'src/components/ui/tooltip.tsx': 1,
    'src/pages/auth/AuthPage.tsx': 2,
    'src/pages/mood/MoodPage.tsx': 2,
  },
  'shadow-literal': {
    'src/components/chat/GrokComposer.tsx': 2,
    'src/components/common/QuestionFlowCard.tsx': 1,
    'src/pages/admin/AdminPage.tsx': 2,
  },
  'rounded-tailwind-default': {
    'src/components/chat/MessageBubble.tsx': 1,
    'src/components/ui/shiny-button.tsx': 1,
  },
  'ease-literal': {
    'src/pages/mood/MoodPage.tsx': 1,
  },
};

const TYPOGRAPHY_GUARDRAIL_RULES = [
  {
    // 覆盖完整的 Tailwind 字号阶梯。此前只拦 xs|sm|base，导致 lg/xl/2xl/3xl/4xl
    // 长期处于门禁盲区：它们既不受 token 链约束，也不会被拦下，于是页面标题只能
    // 借用聊天 token、卡片标题直接落回 Tailwind 默认值。
    id: 'tailwind-font-size-scale',
    fileExtensions: new Set(['.tsx']),
    pattern: /\btext-(xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl|8xl|9xl)\b/g,
    message: '禁止使用 Tailwind 默认字号类，请改用 .text-token-* 语义工具类',
  },
  {
    id: 'tailwind-font-size-arbitrary-px',
    fileExtensions: new Set(['.tsx']),
    pattern: /\btext-\[[^\]]*px\]/g,
    message: '禁止新增 text-[...px]，请改用语义字号 token',
  },
  {
    // 堵住「用 text-[length:var(--font-size-xxx)] 绕过语义工具类」这条路。
    // 这类写法在源码里看不出字号语义，且会跳过 .text-token-* 的统一行高约定。
    id: 'tailwind-font-size-arbitrary-var',
    fileExtensions: new Set(['.tsx']),
    pattern: /\btext-\[length:/g,
    message: '禁止用 text-[length:...] 直接引用字号变量，请改用 .text-token-* 语义工具类',
  },
  {
    id: 'font-size-px-literal',
    fileExtensions: new Set(['.css', '.tsx']),
    pattern: /(?:font-size|fontSize)\s*:\s*[^;\n{}]*\d+(?:\.\d+)?px\b/g,
    message: '禁止新增 font-size/fontSize 的 px 字面量，请改用 token 或语义变量',
  },
];

const run = (command) => {
  execSync(command, {
    stdio: 'inherit',
    cwd: process.cwd(),
  });
};

const normalizeRelativePath = (filePath) => relative(process.cwd(), filePath).replace(/\\/g, '/');

const countPatternMatches = (content, pattern) => {
  const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
  const globalPattern = new RegExp(pattern.source, flags);
  return [...content.matchAll(globalPattern)].length;
};

const collectSourceFiles = (directoryPath) => {
  const entries = readdirSync(directoryPath);
  const files = [];

  for (const entry of entries) {
    const absolutePath = join(directoryPath, entry);
    const stats = statSync(absolutePath);
    if (stats.isDirectory()) {
      if (IGNORED_DIRECTORIES.has(entry)) continue;
      files.push(...collectSourceFiles(absolutePath));
      continue;
    }

    if (!stats.isFile()) continue;
    if (!SOURCE_EXTENSIONS.has(extname(entry))) continue;
    files.push(absolutePath);
  }

  return files;
};

const runStyleGuardrails = () => {
  const sourceFiles = collectSourceFiles(SOURCE_ROOT);
  const styleCounts = new Map();
  const typographyViolations = [];

  for (const filePath of sourceFiles) {
    const relativeFilePath = normalizeRelativePath(filePath);
    const fileExtension = extname(filePath);
    const fileContent = readFileSync(filePath, 'utf8');
    const lines = fileContent.split(/\r?\n/);

    lines.forEach((line, index) => {
      STYLE_GUARDRAIL_RULES.forEach((rule) => {
        if (!rule.pattern.test(line)) return;
        const key = `${rule.id}\u0000${relativeFilePath}`;
        const entry = styleCounts.get(key) ?? {
          rule,
          file: relativeFilePath,
          count: 0,
          samples: [],
        };
        entry.count += 1;
        if (entry.samples.length < 3) {
          entry.samples.push(`${relativeFilePath}:${index + 1}  ${line.trim()}`);
        }
        styleCounts.set(key, entry);
      });
    });

    TYPOGRAPHY_GUARDRAIL_RULES.forEach((rule) => {
      if (!rule.fileExtensions.has(fileExtension)) return;
      const matchCount = countPatternMatches(fileContent, rule.pattern);
      if (matchCount === 0) return;

      const ruleWhitelist = LEGACY_TYPOGRAPHY_WHITELIST[rule.id] ?? {};
      const allowedCount = ruleWhitelist[relativeFilePath] ?? 0;
      if (matchCount <= allowedCount) return;

      typographyViolations.push({
        file: relativeFilePath,
        rule: rule.id,
        message: rule.message,
        matchCount,
        allowedCount,
      });
    });
  }

  // 样式规则按「文件 + 规则」计数后与基线比较，只报超出基线的部分
  const styleViolations = [];
  styleCounts.forEach((entry) => {
    const allowedCount = (LEGACY_STYLE_WHITELIST[entry.rule.id] ?? {})[entry.file] ?? 0;
    if (entry.count <= allowedCount) return;
    styleViolations.push({ ...entry, allowedCount });
  });

  const violations = [...styleViolations, ...typographyViolations];
  if (violations.length > 0) {
    console.error('Style guardrail violations detected:');
    violations.forEach((violation) => {
      if ('line' in violation) {
        console.error(`${violation.file}:${violation.line} [${violation.rule}] ${violation.message}`);
        console.error(`  ${violation.content}`);
        return;
      }

      if ('matchCount' in violation) {
        console.error(
          `${violation.file} [${violation.rule}] ${violation.message}（当前 ${violation.matchCount}，白名单上限 ${violation.allowedCount}）`,
        );
        return;
      }

      console.error(
        `${violation.file} [${violation.rule.id}] ${violation.rule.message}（当前 ${violation.count}，基线允许 ${violation.allowedCount}）`,
      );
      violation.samples.forEach((sample) => console.error(`  ${sample}`));
    });
    process.exit(1);
  }
};

/** 读取 utilities-typography.css 里定义的所有 .text-token-* 工具类名 */
const readTypographyTokenClasses = () => {
  if (!existsSync(TYPOGRAPHY_UTILITIES_FILE)) {
    throw new Error(`未找到 ${TYPOGRAPHY_UTILITIES_FILE}，请确认文件未被移动或改名。`);
  }
  const content = readFileSync(TYPOGRAPHY_UTILITIES_FILE, 'utf8');
  return [...content.matchAll(/\.(text-token-[a-z0-9-]+)\s*\{/g)].map((match) => match[1]);
};

/**
 * 类名合并门禁：cn() 必须保留自定义字号工具类。
 *
 * 背景：tailwind-merge 的默认配置不认识 text-token-*，会把它们当作「文字颜色」，
 * 于是和 text-foreground / text-muted-foreground 之类的颜色类一起传入时会被丢弃，
 * 字号 token 静默失效。这种失效在源码、类型检查、构建产物里全都看不出来。
 *
 * 这里直接加载**真实的 cn** 做行为验证，而不是去匹配 utils.ts 里的配置文本：
 * 配置怎么写不重要，合并行为对不对才重要。同时也覆盖「新增了 text-token-* 但忘了
 * 注册进 font-size 分组」的情况。
 */
const runClassMergeGuardrails = async () => {
  const tokenClasses = readTypographyTokenClasses();
  if (tokenClasses.length === 0) {
    throw new Error(`${TYPOGRAPHY_UTILITIES_FILE} 中未找到任何 .text-token-* 工具类，请确认文件内容未被清空。`);
  }

  // 把 TS 版 cn 转成 ESM 落到 node_modules/.cache 下再动态 import。
  const { code } = await transformWithEsbuild(readFileSync(CLASS_MERGE_MODULE, 'utf8'), CLASS_MERGE_MODULE, {
    loader: 'ts',
    format: 'esm',
  });
  mkdirSync(GUARD_CACHE_DIR, { recursive: true });
  const guardModulePath = join(GUARD_CACHE_DIR, 'cn-guard.mjs');
  writeFileSync(guardModulePath, code);
  const { cn } = await import(pathToFileURL(guardModulePath).href);

  // 与一个颜色类一起传入：修复前字号类会在这里被丢掉。
  const dropped = tokenClasses.filter((tokenClass) => !cn(`${tokenClass} text-muted-foreground`).includes(tokenClass));

  if (dropped.length > 0) {
    throw new Error(
      [
        'cn() 丢弃了自定义字号工具类（tailwind-merge 把它们误判成文字颜色）：',
        ...dropped.map((tokenClass) => `  ${tokenClass}`),
        `请检查 ${CLASS_MERGE_MODULE} 中的 extendTailwindMerge 配置。`,
      ].join('\n'),
    );
  }

  console.log(`Class merge check passed. (${tokenClasses.length} 个 text-token-* 工具类均被保留)`);
};

/**
 * 读取生成产物快照（缺失时记为 ''，便于把「产物缺失」也判定为漂移）。
 * 用于替代原先基于 `git status` 的漂移检测：不依赖 git 是否存在，
 * 因而在 Docker 构建上下文、tarball 部署等非 git 检出环境中同样可用。
 */
const readGeneratedSnapshot = () =>
  new Map(
    GENERATED_FILES.map((filePath) => [filePath, existsSync(filePath) ? readFileSync(filePath, 'utf8') : '']),
  );

try {
  runStyleGuardrails();
  await runClassMergeGuardrails();

  // 先快照、再重新生成、后比对：直接校验「token 源 → 生成产物」这一核心不变量。
  // 若 tokens.json 已改动而生成产物未同步，重新生成后内容必然变化，从而被检出。
  const before = readGeneratedSnapshot();
  run('npm run token:build');
  const after = readGeneratedSnapshot();

  const drifted = GENERATED_FILES.filter((filePath) => before.get(filePath) !== after.get(filePath));

  if (drifted.length > 0) {
    console.error('Generated token files changed. Please commit regenerated artifacts.');
    drifted.forEach((filePath) => console.error(`  ${filePath}`));
    process.exit(1);
  }

  console.log('Token drift check passed.');
} catch (error) {
  // 打印真实原因，避免把「环境问题」误报成「token 漂移」。
  // 标题保持中性：本脚本除了漂移检测，还包含样式门禁与类名合并门禁。
  console.error('Token check failed.');
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}

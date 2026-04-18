import { execSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const GENERATED_FILES = ['src/generated/tokens.css', 'src/generated/tokens.ts'];
const SOURCE_ROOT = 'src';
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.css']);
const IGNORED_DIRECTORIES = new Set(['generated']);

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
};

const TYPOGRAPHY_GUARDRAIL_RULES = [
  {
    id: 'tailwind-font-size-scale',
    fileExtensions: new Set(['.tsx']),
    pattern: /\btext-(xs|sm|base)\b/g,
    message: '禁止新增 text-xs/text-sm/text-base，请改用 Typography 语义类或 token 映射',
  },
  {
    id: 'tailwind-font-size-arbitrary-px',
    fileExtensions: new Set(['.tsx']),
    pattern: /\btext-\[[^\]]*px\]/g,
    message: '禁止新增 text-[...px]，请改用语义字号 token',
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
  const lineViolations = [];
  const typographyViolations = [];

  for (const filePath of sourceFiles) {
    const relativeFilePath = normalizeRelativePath(filePath);
    const fileExtension = extname(filePath);
    const fileContent = readFileSync(filePath, 'utf8');
    const lines = fileContent.split(/\r?\n/);

    lines.forEach((line, index) => {
      STYLE_GUARDRAIL_RULES.forEach((rule) => {
        if (!rule.pattern.test(line)) return;
        lineViolations.push({
          file: relativeFilePath,
          line: index + 1,
          rule: rule.id,
          message: rule.message,
          content: line.trim(),
        });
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

  const violations = [...lineViolations, ...typographyViolations];
  if (violations.length > 0) {
    console.error('Style guardrail violations detected:');
    violations.forEach((violation) => {
      if ('line' in violation) {
        console.error(`${violation.file}:${violation.line} [${violation.rule}] ${violation.message}`);
        console.error(`  ${violation.content}`);
        return;
      }

      console.error(
        `${violation.file} [${violation.rule}] ${violation.message}（当前 ${violation.matchCount}，白名单上限 ${violation.allowedCount}）`,
      );
    });
    process.exit(1);
  }
};

try {
  runStyleGuardrails();
  run('npm run token:build');
  const status = execSync(`git status --porcelain -- ${GENERATED_FILES.join(' ')}`, {
    encoding: 'utf8',
    cwd: process.cwd(),
  }).trim();

  if (status.length > 0) {
    console.error('Generated token files changed. Please commit regenerated artifacts.');
    console.error(status);
    process.exit(1);
  }

  console.log('Token drift check passed.');
} catch (error) {
  console.error('Token drift check failed.');
  process.exit(1);
}

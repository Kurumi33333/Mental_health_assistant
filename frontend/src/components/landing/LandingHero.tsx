import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DriftWall } from '@/components/ui/drift-wall';
import RotatingText from '@/components/ui/rotating-text';
import { SoftAurora } from '@/components/ui/soft-aurora';
import { ScrollFloat } from '@/components/ui/scroll-float';
import { ShuffleText } from '@/components/ui/shuffle-text';
import { StarBorder } from '@/components/ui/star-border';
import { FRAMER_MOTION, MOTION_FOUNDATION } from '@/lib/motion-config';
import { gsap, SCROLL_EASE, SCRUB, useGSAP } from '@/lib/landing-scroll';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { prefetchRoutes } from '@/lib/prefetch-routes';
import { landingAudio } from '@/lib/landing-audio';
import { BreathingOrb } from './BreathingOrb';
import { LANDING_LOOP_SEC } from './landing-motion';

/**
 * 每种心情的「颜色 + 回应」。
 *
 * 选中一张卡 = 极光与呼吸球被染成这种心情的颜色，副文案换成一句回应，
 * 而不是立刻跳走：先被「接住」，再决定要不要开始聊。
 * `tint` 是呼吸球主色，`aurora` 是极光两层色；都在同一明度带内，保证文字对比度不受影响。
 * 顺序与 `MOOD_CARDS` 一一对应。
 */
const MOOD_THEMES = [
  { tint: '#6C8FB5', aurora: ['#6C8FB5', '#A9C3DD'], reply: '低落也值得被好好对待。我们慢慢来，不着急。' },
  { tint: '#8F8FB8', aurora: ['#8F8FB8', '#C3C3DE'], reply: '有点闷的时候，说出来就会透一口气。' },
  { tint: '#3E9A6B', aurora: ['#3E9A6B', '#8FD3A8'], reply: '平稳很珍贵。想聊聊是什么在托着你吗？' },
  { tint: '#4FB59A', aurora: ['#4FB59A', '#A6E0CF'], reply: '真好。想把这份轻松多留一会儿吗？' },
  { tint: '#E0A24A', aurora: ['#E0A24A', '#F3D49A'], reply: '愉快值得被记住，来说说发生了什么。' },
] as const;
const MOOD_LABELS = ['低落', '沉闷', '平稳', '轻松', '愉快'] as const;
const DEFAULT_THEME = { tint: '#3E9A6B', aurora: ['#3E9A6B', '#8FD3A8'] } as const;

/** 极光两层色：与 `LandingPage` 的 SplashCursor 绿色板同源（中绿 / 浅苔绿），保持全页一个色相 */

/**
 * 落地页 Hero。
 *
 * 设计要点（改前先读）：
 * 1. **配色纪律**：文字一律墨色 token（`--text-primary/secondary/tertiary` / `--text-brand`），
 *    绝不把浅色底纹 token（primary/secondary/accent/muted）当作前景色——它们对卡片底
 *    对比度仅约 1.2:1，等于隐形。点缀绿用
 *    `--severity-low-ink`（#3F6B55，5.79:1）——复用现有 token，不新增。
 * 2. **字号**：主标题走 `.text-token-display-hero`（clamp 36–52px，token 链新档）。
 *    勿写死字号，也勿用 Tailwind 默认字号工具类（会被门禁 `tailwind-font-size-scale` 拦截）。
 * 3. **衬线**：主标题、引言用 `font-content`。⚠️ 本项目 `fontFamily` 被完整覆盖，
 *    **没有 `serif` 键**，`font-serif` 是无效类，衬线只能用 `font-content`。
 * 4. **动效**：入场走 `FRAMER_MOTION.entrance.*`，hover/active 走 `MOTION_FOUNDATION.css.hover.*`，
 *    全部源自 token 链，**不新造时长/缓动常量**；reduced-motion 下位移归零。
 * 5. **右侧视觉**：`BounceCards` 扇形**心情 emoji** 卡片（不是照片）。
 *    ⚠️ 2026-10-13 由 5 张意境照片改为 emoji：照片表达的是「氛围」，与下方
 *    「挑一张最接近此刻的，从它开始聊」这句引导语的关联太弱；这一步要的是
 *    「你此刻是哪一种情绪」，emoji 才是直接的情绪符号。emoji 与 `label`
 *    **刻意复用 `MoodPage` 的心情选项**，让落地页与产品内是同一套语言。
 *    悬停散开、点击进入对话。卡片尺寸按视口分三档，避免窄屏溢出。
 * 6. **页眉文案**：Hero 只保留「眉标 + 主标题 + 副文案 + CTA」四段，数据条已移到
 *    收尾的沉浸段落（`LandingImmersive`），避免首屏信息过载。
 * 7. **主标题第一行 = 静态前缀 + 色块内轮换词**：`RotatingText`（React Bits，1:1 移植）。
 *    ⚠️ **不要把它做成「裸文字独立成行」**：官方 demo 的观感来自「静态前缀 + 有色块容器」，
 *    底色放在**跨切换持续存在的那一层**（现为 `RotatingText` 外面的 wrapper），
 *    既遮住 `mode="wait"` 下那 ~480ms 的必然空白，又是宽度动画的宿主。
 *    裸文字独立成行的实测代价：整行空白 ≈344ms、宽度瞬变。
 *    组件内部不写字号，完全继承 `<h1>` 的 `.text-token-display-hero`。
 *    ⚠️ **色块宽度不由 `RotatingText` 的 `layout` 驱动**（实测不生效）→ 见
 *    `ROTATING_CHIP_SPRING` 与 `chipRulerRef` 那段注释。
 */

/**
 * 右侧「此刻心情」扇形卡片 —— **emoji 版**。
 *
 * ⚠️ 与 `src/pages/mood/MoodPage.tsx` 的「此刻的心情更像哪一种？」选项**刻意保持一致**
 * （😞低落 😕沉闷 😌平稳 🙂轻松 😄愉快）：
 * 落地页让用户选一次心情，进产品后还会再选一次 —— 两边必须是同一套 emoji 语言，
 * 否则同一个「低落」在两个页面是两个符号，用户会以为不是一回事。
 * **改这里请同步改 `MoodPage.tsx`**（那 5 条 `options`），别让两边漂移。
 *
 * 顺序从负向到正向排列：扇形从左到右恰好是一个情绪谱，点击任意一张都进对话。
 */
const MOOD_CARDS = [
  { emoji: '😞', label: '低落' },
  { emoji: '😕', label: '沉闷' },
  { emoji: '😌', label: '平稳' },
  { emoji: '🙂', label: '轻松' },
  { emoji: '😄', label: '愉快' },
];

/**
 * 色块内的轮换词（`RotatingText`）。
 *
 * 结构对齐官方 demo：**静态前缀 + 有色块的轮换词**，同行。
 * 「让每一次」是固定前缀，色块里换词 —— 每一句都能独立补全
 * 「让每一次 ______」这个句子。
 *
 * ⚠️ **刻意让相邻两条的字数都不同**（2/4/2/4/2/3 交替）：色块要「随文字长短伸缩」，
 * 前提就是每一条的宽度不同。官方 demo 用 `thinking/coding/components!`（长度差很大）
 * 正是为了展示宽度过渡。
 * ⚠️ 中文单字宽度一致 → **同字数的词宽度完全相同**，两个 2 字词之间切换是**没有伸缩**的。
 * 所以顺序是刻意排的，别随手重排：只要相邻两条字数不同，6 次切换就 6 次都在伸缩。
 *
 * ⚠️ 最长的词 4 字，别再长：h1 是 `max-w-[15em]`，390px 视口下
 * 「让每一次 + 4 字色块」≈ 307px，已接近 342px 的可视宽度上限（≤320px 会换行）。
 */
const HERO_ROTATING_WORDS = ['倾诉', '自我怀疑', '疲惫', '情绪低落', '不安', '撑不住'];

/** 字符入/退场过渡：**官方 demo 原值**，保持 1:1。 */
const ROTATING_TEXT_SPRING = { type: 'spring', damping: 30, stiffness: 400 } as const;

/**
 * 色块**宽度伸缩**的过渡（独立于字符动画）。
 *
 * ⚠️ 为什么不能靠 `RotatingText` 根节点那个 `layout`：实测**它根本不生效** ——
 * 色块宽度 125.84px → 230.91px 是**一帧跳完**的。原因是根节点只在 `currentTextIndex`
 * 变化时重新渲染，而新文案挂载发生在 ~480ms 之后、`AnimatePresence` 内部换 child 的
 * 那一刻；**根节点那一刻不渲染 → framer 无从测量 → 没有补间**。
 * （官方 demo 也是这个结构，所以它多半同样没有宽度补间，只是词长差太大不容易察觉。）
 *
 * 解法：宽度改由**外层 wrapper** 显式 `animate={{ width }}` 驱动 —— wrapper 订阅
 * `onNext` 给出的下标，在**文案切换的同一帧**（而不是 480ms 后）就开始伸缩。
 * 这样反而更好看：旧词往上滑出的同时，色块已经在变形。
 *
 * 顺带解开了「一个 `transition` 两用」的耦合：字符动画保持官方值不动，宽度单独调。
 * `damping 18 / stiffness 260` → 阻尼比 ζ = 18 / (2·√260) ≈ 0.56 → 到位后有一次
 * 约 **12%** 的回弹（官方值 ζ≈0.75 只有 2.8%，肉眼几乎看不出「弹」）。
 */
const ROTATING_CHIP_SPRING = { type: 'spring', damping: 18, stiffness: 260 } as const;

/**
 * 轮换词色块的样式（**同时用于可见色块与隐形尺子**，所以它必须只描述「盒子」，
 * 不能带任何影响字宽的属性）。
 *
 * 为什么用**内联 style** 而不是 Tailwind 类：底色是 `color-mix(...)`，写成 Tailwind
 * 任意值要把空格换成下划线，可读性极差。
 *
 * ⚠️ 底色放在**外层 wrapper**（跨切换持续存在）：
 *   ① 色块始终在 → 遮住 `mode="wait"` 下那 ~480ms 的必然空白；
 *   ② wrapper 订阅 `onNext`，是宽度动画的宿主（见 `ROTATING_CHIP_SPRING`）。
 * `overflow: hidden` 放这里（而不是只放 split 层）才能让「色块比文字窄」时裁掉溢出。
 *
 * 配色：`--accent-positive` 是 2026-10-12 新增的**亮正绿**（`#2BC94F`，色相 ≈134°），
 * 走的是 `tokens.json → style-dictionary → generated` 那条链，不是就地写死色值。
 * 设计系统里原有的绿只有 `--severity-low`(#7FBE9F，灰调鼠尾草绿 —— 它为了「低风险」
 * 语义刻意压低了饱和度)，拿来当高亮色太闷，所以另开了一个 `positive` 家族。
 * `58%` 的 mix 合成到暖底(#FAF3EA)上 = `rgb(130,219,144)`，文字用配套墨色
 * `--accent-positive-ink`(#0A4A2A)，实测对比度 **6.14:1**（大字 AA 只需 3:1）。
 */
const ROTATING_CHIP_STYLE: CSSProperties = {
  backgroundColor: 'color-mix(in srgb, var(--accent-positive) 58%, transparent)',
  color: 'var(--accent-positive-ink)',
  borderRadius: 'var(--radius-md)',
  padding: '0.04em 0.2em 0.08em',
  overflow: 'hidden',
};

const NAV_ITEMS = [
  { label: '对话', to: '/chat' },
  { label: '测评', to: '/assessment' },
  { label: '陪伴', to: '/mood' },
];

/**
 * 用户「即将跳转」时的预热钩子。
 *
 * 为什么需要：`/auth` 是懒加载 chunk，若等点击后才下载，从落地页进入登录页会
 * 出现约 300ms 的 Suspense 空白兜底（整屏转圈）——表现为顶部「闪一下」。
 * 在 hover / 触摸 / 聚焦的瞬间就发起预热，把下载移到点击之前，跳转即完成。
 */
const warmAuthChunk = () => prefetchRoutes(['auth']);
const warmChatChunk = () => prefetchRoutes(['chat']);
const warmAssessmentChunk = () => prefetchRoutes(['assessment']);

/** 底部漂移的情绪词带：整屏最后一层「声势」，也是对下一段的预告 */
const HERO_WORDS = [['倾诉', '疲惫', '不安', '自我怀疑', '睡不着', '想哭', '撑不住', '被理解', '慢一点', '喘口气', '被听见', '安心']];

export function LandingHero() {
  const navigate = useNavigate();
  const { prefersReducedMotion, allowStaggerMotion } = useMotionPreferences();

  const heroRootRef = useRef<HTMLDivElement>(null);
  const heroContentRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLAnchorElement>(null);
  const scrollCueInView = useInView(scrollCueRef, { amount: 0.5 });

  /**
   * 离场：把首屏「推远」。
   *
   * ⚠️ 动的是**包住整块内容的外层 div**，不是里面那些 `motion.*` ——
   * framer 的入场动画会把 `transform`/`opacity` 写进**行内样式**，
   * GSAP 再往同一批元素上写就会互相覆盖。套一层专属 wrapper，两套动画各写各的元素。
   * ⚠️ `ease` 必须是 `linear`：这是与滚动位置**严格同步**的视差量。
   */
  useGSAP(
    () => {
      const root = heroRootRef.current;
      const content = heroContentRef.current;
      if (prefersReducedMotion || !root || !content) return;

      gsap.fromTo(
        content,
        { yPercent: 0, opacity: 1, scale: 1 },
        {
          yPercent: -9,
          opacity: 0.15,
          scale: 0.96,
          ease: SCROLL_EASE.linear,
          scrollTrigger: { trigger: root, start: 'top top', end: 'bottom top', scrub: SCRUB.sync },
        },
      );
    },
    { scope: heroRootRef, dependencies: [prefersReducedMotion], revertOnUpdate: true },
  );

  /**
   * 情绪泡：入场依次「弹」出 → 常驻缓慢漂浮（各自相位不同）→ 指针视差。
   *
   * 视差用 `quickTo` 写 stage 的 x/y，指针在 hero 里移动，整组泡与光环朝反方向偏一点，
   * 有「悬浮在空气里」的纵深。reduced-motion：全部静止。
   */
  useGSAP(
    () => {
      const root = heroRootRef.current;
      const stage = stageRef.current;
      if (!root || !stage) return;
      const bubbles = gsap.utils.toArray<HTMLElement>('.hero-mood', stage);
      if (prefersReducedMotion) {
        gsap.set(bubbles, { opacity: 1, scale: 1 });
        return;
      }
      gsap.fromTo(
        bubbles,
        { scale: 0, opacity: 0, y: 40 },
        { scale: 1, opacity: 1, y: 0, ease: SCROLL_EASE.pop, duration: 0.9, stagger: 0.09, delay: 0.9 },
      );
      bubbles.forEach((el, i) => {
        gsap.to(el.querySelector('.hero-mood__float'), {
          y: i % 2 === 0 ? -12 : 12,
          duration: 2.4 + i * 0.35,
          ease: SCROLL_EASE.drift,
          repeat: -1,
          yoyo: true,
          delay: i * 0.2,
        });
      });
      gsap.fromTo(
        '.hero-ring',
        { scale: 0.4, opacity: 0 },
        { scale: 1, opacity: 1, duration: 1.6, ease: SCROLL_EASE.settle, stagger: 0.18, delay: 0.1 },
      );

      const layers = gsap.utils.toArray<HTMLElement>('[data-depth]', root);
      const movers = layers.map((el) => ({
        x: gsap.quickTo(el, 'x', { duration: 1.1, ease: 'power3.out' }),
        y: gsap.quickTo(el, 'y', { duration: 1.1, ease: 'power3.out' }),
        depth: Number(el.dataset.depth) || 0,
      }));
      const onMove = (e: globalThis.PointerEvent) => {
        const r = root.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        movers.forEach((m) => {
          m.x(-nx * m.depth);
          m.y(-ny * m.depth);
        });
      };
      root.addEventListener('pointermove', onMove);
      return () => root.removeEventListener('pointermove', onMove);
    },
    { scope: heroRootRef, dependencies: [prefersReducedMotion], revertOnUpdate: true },
  );

  // ── 轮换词色块的宽度伸缩 ────────────────────────────────────────────
  // 色块宽度不交给 `RotatingText` 的 `layout`（实测不生效，原因见
  // `ROTATING_CHIP_SPRING` 的注释），而是：下标来自 `onNext` → 量出目标宽度 →
  // 由 wrapper 自己 spring 过去。
  const [wordIndex, setWordIndex] = useState(0);
  const [chipWidths, setChipWidths] = useState<number[]>([]);
  const chipRulerRef = useRef<HTMLSpanElement>(null);

  /**
   * 量出每个词「色块应有的宽度」（含左右 padding）。
   * 尺子是 `visibility: hidden` 的**在流内**元素，字号/字体完全继承 h1；
   * 视口变化会改 h1 字号 → `ResizeObserver` 盯着该行重测。
   */
  useLayoutEffect(() => {
    const host = chipRulerRef.current;
    if (!host) return;
    const measure = () => {
      const next = Array.from(host.children).map((el) => Math.round(el.getBoundingClientRect().width * 100) / 100);
      // 0.5px 抖动阈值：避免 ResizeObserver ↔ setState 互相触发成环
      setChipWidths((prev) =>
        prev.length === next.length && prev.every((w, i) => Math.abs(w - next[i]) < 0.5) ? prev : next,
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host.parentElement ?? host);
    return () => ro.disconnect();
  }, []);

  const chipWidth = chipWidths[wordIndex];

  // 入场变体：复用 FRAMER_MOTION.entrance.fadeUp 的位移与缓动（不新造常量）。
  const fadeUp = (order: number) => ({
    variants: {
      hidden: prefersReducedMotion ? { opacity: 0, y: 0 } : FRAMER_MOTION.entrance.fadeUp.initial,
      visible: {
        ...FRAMER_MOTION.entrance.fadeUp.animate,
        transition: {
          duration: prefersReducedMotion
            ? FRAMER_MOTION.reducedMotion.duration
            : FRAMER_MOTION.entrance.fadeUp.transition.duration,
          ease: FRAMER_MOTION.entrance.fadeUp.transition.ease,
          delay: allowStaggerMotion ? order * 0.08 : 0,
        },
      },
    },
  });

  const openChat = () => {
    landingAudio.confirm();
    prefetchRoutes(['chat']);
    navigate('/chat');
  };

  // 选中的心情（下标）；null = 还没选
  const [mood, setMood] = useState<number | null>(null);
  const theme = mood === null ? DEFAULT_THEME : MOOD_THEMES[mood];
  const selectMood = (index: number) => {
    setMood(index);
    prefetchRoutes(['chat']);
    landingAudio.mood(index);
  };

  return (
    <div ref={heroRootRef} className="relative flex min-h-dvh w-full flex-col overflow-hidden">
      {/* 极淡网格底纹：与 body 的噪点纹理叠合 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.45]"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(90,60,30,0.055) 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
      />
      {/* 极光：铺满整屏、更浓，随心情换色 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
      >
        <SoftAurora color1={theme.aurora[0]} color2={theme.aurora[1]} opacity={0.85} bandHeight={0.9} noiseAmplitude={3.6} noiseFrequency={1.5} />
      </div>

      {/* 巨型呼吸球 + 缓缓反向旋转的光环：整屏的「心脏」，随指针做纵深视差 */}
      <div aria-hidden data-depth="26" className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="relative h-[min(88vmin,880px)] w-[min(88vmin,880px)]">
          <BreathingOrb tint={theme.tint} showLabel={false} className="inset-[-8%]" />
          <div className="hero-ring absolute inset-[6%] rounded-full border border-dashed border-[color-mix(in_srgb,var(--text-brand)_32%,transparent)] motion-safe:animate-[spin_90s_linear_infinite]" />
          <div className="hero-ring absolute inset-[-4%] rounded-full border border-[color-mix(in_srgb,var(--text-brand)_18%,transparent)] motion-safe:animate-[spin_140s_linear_infinite_reverse]">
            <span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[color:var(--accent-positive)] shadow-[0_0_24px_var(--accent-positive)]" />
          </div>
        </div>
      </div>

      <div
        ref={heroContentRef}
        className="landing-hero-content relative mx-auto flex w-full max-w-7xl flex-1 flex-col px-6 py-6 sm:px-10 sm:py-6"
      >
        {/* 顶栏 */}
        <motion.header
          {...fadeUp(0)}
          initial="hidden"
          animate="visible"
          className="flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--text-brand)]" aria-hidden />
            <span className="text-token-meta font-medium tracking-[0.08em] text-[color:var(--text-tertiary)]">
              心屿 · MENTAL HEALTH
            </span>
          </div>

          <nav className="flex items-center gap-1 sm:gap-2" aria-label="主导航">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className="rounded-[var(--radius-pill)] px-3 py-2 text-token-meta text-[color:var(--text-tertiary)] transition-colors motion-duration-normal motion-ease-out hover:bg-[color:var(--surface-bg-hover)] hover:text-[color:var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-brand)]/40"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/auth"
              onMouseEnter={warmAuthChunk}
              onFocus={warmAuthChunk}
              onTouchStart={warmAuthChunk}
              className="ml-1 rounded-[var(--radius-pill)] border border-[color:var(--border-emphasis)] px-4 py-2 text-token-meta font-medium text-[color:var(--text-brand)] transition-[background-color,border-color,box-shadow] motion-duration-normal motion-ease-out hover:bg-[color:var(--surface-bg-hover)] hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-brand)]/40 sm:ml-2"
            >
              登录
            </Link>
          </nav>
        </motion.header>

        {/* 主体：居中的巨幅标题 + 副文案 + CTA */}
        <div ref={stageRef} className="flex flex-1 flex-col items-center justify-center py-4 text-center">
          <motion.div {...fadeUp(1)} initial="hidden" animate="visible" className="mb-7 inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--severity-low-ink)]" aria-hidden />
            <ShuffleText
              text="一个安全的角落"
              charset="心安静柔缓暖光呼吸陪伴听见"
              scrambleMs={700}
              replayOnHover
              onScramble={() => landingAudio.scramble()}
              className="text-token-meta font-medium tracking-[0.3em] text-[color:var(--severity-low-ink)]"
            />
          </motion.div>

          <motion.h1
            {...fadeUp(2)}
            initial="hidden"
            animate="visible"
            data-depth="-14"
            className="landing-hero-title font-content font-normal tracking-[0.01em] text-[color:var(--text-primary)]"
          >
            {/*
              第一行 = 静态前缀「让每一次」+ 色块内的轮换词。⚠️ 用 `items-center` 而不是
              `items-baseline`：色块带 `overflow: hidden`，按 CSS 规范其基线退化为下外边距边缘，
              baseline 对齐会把色块顶飞。
            */}
            <span className="relative flex flex-wrap items-center justify-center gap-x-[0.12em]">
              <span>让每一次</span>

              {/* 色块本体 = 这一层 wrapper（**不是** `RotatingText` 的根节点），宽度由它自己 spring */}
              <motion.span
                initial={false}
                animate={chipWidth === undefined ? undefined : { width: chipWidth }}
                transition={
                  prefersReducedMotion ? { duration: FRAMER_MOTION.reducedMotion.duration } : ROTATING_CHIP_SPRING
                }
                style={ROTATING_CHIP_STYLE}
                className="inline-flex shrink-0 items-center"
              >
                <RotatingText
                  texts={HERO_ROTATING_WORDS}
                  onNext={(i: number) => {
                    setWordIndex(i);
                    landingAudio.bubble(i);
                  }}
                  staggerFrom="last"
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '-120%' }}
                  staggerDuration={0.025}
                  mainClassName="shrink-0"
                  splitLevelClassName="overflow-hidden shrink-0"
                  transition={ROTATING_TEXT_SPRING}
                  rotationInterval={2400}
                  auto={!prefersReducedMotion}
                />
              </motion.span>

              {/* 隐形尺子：必须 `invisible`（仍参与布局）而不是 `hidden`，`absolute` 让它不占位 */}
              <span ref={chipRulerRef} aria-hidden className="pointer-events-none invisible absolute whitespace-nowrap">
                {HERO_ROTATING_WORDS.map((word) => (
                  <span key={word} style={ROTATING_CHIP_STYLE} className="inline-block">
                    {word}
                  </span>
                ))}
              </span>
            </span>
            <ScrollFloat as="span" className="block" start="top 100%" stagger={0.08} onChar={(i) => landingAudio.key(i)}>
              都被温柔接住
            </ScrollFloat>
          </motion.h1>

          <motion.p
            {...fadeUp(3)}
            initial="hidden"
            animate="visible"
            className="text-token-body mt-6 max-w-[26em] leading-[1.9] text-[color:var(--text-secondary)]"
          >
            基于专业心理学量表与对话模型，陪你梳理情绪、理解自己。不评判，不催促，按你的节奏来。
          </motion.p>

          <motion.div
            {...fadeUp(4)}
            initial="hidden"
            animate="visible"
            className="mt-7 flex flex-wrap items-center justify-center gap-6"
          >
            <StarBorder color="var(--accent-positive)" speed="5s">
              <Button asChild size="lg" className="rounded-[var(--radius-pill)] px-9">
                <Link to="/chat" onMouseEnter={warmChatChunk} onFocus={warmChatChunk} onTouchStart={warmChatChunk}>
                  开始对话
                </Link>
              </Button>
            </StarBorder>
            <Link
              to="/assessment"
              onMouseEnter={warmAssessmentChunk}
              onFocus={warmAssessmentChunk}
              onTouchStart={warmAssessmentChunk}
              className="group inline-flex items-center gap-1.5 text-token-button-md font-medium text-[color:var(--text-brand)] underline-offset-4 transition-[color,gap] motion-duration-normal motion-ease-out hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-brand)]/40"
            >
              先做个情绪测评
              <ArrowRight
                className={`h-4 w-4 ${MOTION_FOUNDATION.css.hover.iconButton.className} ${
                  prefersReducedMotion ? '' : 'group-hover:translate-x-1'
                }`}
                strokeWidth={1.75}
                aria-hidden
              />
            </Link>
          </motion.div>

          {/* 情绪泡：一排在空气里漂浮的大泡，点哪个，整屏（极光 / 球 / 回应）就被染成那种心情 */}
          <div data-depth="18" className="mt-6 w-full">
            <div className="flex flex-nowrap items-end justify-center gap-2 sm:gap-6" role="group" aria-label="此刻的心情">
              {MOOD_CARDS.map((card, i) => {
                const active = mood === i;
                return (
                  <button
                    key={card.label}
                    type="button"
                    data-sound="off"
                    aria-pressed={active}
                    aria-label={card.label}
                    onPointerEnter={() => landingAudio.tick(i)}
                    onClick={() => selectMood(i)}
                    style={{ marginBottom: `${[0, 14, 26, 14, 0][i]}px`, opacity: prefersReducedMotion ? 1 : 0 }}
                    className="hero-mood group relative focus-visible:outline-none"
                  >
                    <span className="hero-mood__float flex flex-col items-center gap-2">
                      <span
                        className="hero-mood__bubble flex items-center justify-center rounded-full border backdrop-blur-md transition-[transform,box-shadow,border-color,background-color] motion-duration-normal group-hover:-translate-y-1.5 group-hover:scale-110 group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-[color:var(--text-brand)]"
                        style={{
                          borderColor: active ? MOOD_THEMES[i].tint : 'var(--border-default)',
                          backgroundColor: active
                            ? `color-mix(in srgb, ${MOOD_THEMES[i].tint} 22%, white)`
                            : 'color-mix(in srgb, white 55%, transparent)',
                          boxShadow: active ? `0 12px 40px ${MOOD_THEMES[i].tint}66` : '0 8px 24px rgba(60,40,20,0.08)',
                        }}
                      >
                        <span className="hero-mood__emoji" aria-hidden>
                          {card.emoji}
                        </span>
                      </span>
                      <span
                        className={`text-token-meta tracking-[0.2em] transition-colors motion-duration-normal ${
                          active ? 'text-[color:var(--text-primary)]' : 'text-[color:var(--text-tertiary)]'
                        }`}
                      >
                        {card.label}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mx-auto mt-4 flex min-h-[3.25rem] max-w-[34ch] flex-col items-center gap-3 text-center [text-wrap:balance]" aria-live="polite">
              <p className="text-token-meta leading-[1.7] text-[color:var(--text-tertiary)]">
                {mood === null ? '挑一个最接近此刻的，从它开始聊。' : MOOD_THEMES[mood].reply}
              </p>
              {mood !== null ? (
                <motion.div
                  key={mood}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: FRAMER_MOTION.duration.normal }}
                >
                  <Button size="lg" className="rounded-[var(--radius-pill)] px-6" onClick={openChat} onMouseEnter={warmChatChunk}>
                    带着「{MOOD_LABELS[mood]}」开始对话
                  </Button>
                </motion.div>
              ) : null}
            </div>
          </div>
        </div>

        {/* 底部：漂移的情绪词带 + 继续探索 */}
        <div className="-mx-6 sm:-mx-10">
          <div className="[mask-image:linear-gradient(to_right,transparent,black_14%,black_86%,transparent)]">
            <DriftWall
              rows={HERO_WORDS}
              baseSeconds={60}
              renderItem={(text, _row, i) => (
                <span
                  onPointerEnter={() => landingAudio.tick(i)}
                  className="landing-hero-word inline-block whitespace-nowrap font-content"
                >
                  {text}
                </span>
              )}
            />
          </div>
          <div className="mt-4 flex justify-center">
            <a
              ref={scrollCueRef}
              href="#landing-process"
              className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] py-1 text-token-meta font-medium text-[color:var(--text-tertiary)] transition-colors motion-duration-normal motion-ease-out hover:text-[color:var(--text-brand)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-brand)]/40"
            >
              <span>继续向下探索</span>
              <motion.span
                aria-hidden
                animate={scrollCueInView && !prefersReducedMotion ? { y: [0, 5, 0] } : { y: 0 }}
                transition={
                  scrollCueInView && !prefersReducedMotion
                    ? { duration: LANDING_LOOP_SEC.pulse, repeat: Infinity, ease: 'easeInOut' }
                    : { duration: 0 }
                }
              >
                <ChevronDown className="h-4 w-4" />
              </motion.span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LandingHero;

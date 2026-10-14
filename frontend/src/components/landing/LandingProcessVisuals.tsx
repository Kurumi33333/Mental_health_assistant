import { useEffect, useRef } from 'react';

import { gsap, SCROLL_EASE, useGSAP } from '@/lib/landing-scroll';
import { LANDING_LOOP_SEC } from './landing-motion';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

/**
 * 落地页 · 「三步」段落右侧的三块视觉示意（2026-10-13 加动效）。
 *
 * ── 分工（改前必读）────────────────────────────────────────────────────────
 * 动效刻意分成**两套**，因为它们的时间基准根本不同：
 *
 * · **入场**挂在父组件 `LandingProcess` 的滚动时间轴上（`enterProcessVisual`）。
 *   和左栏文字是**同一条 scrub 轴** —— 于是「标题逐字滑上来」和「折线画出来」
 *   永远同步，往回滚也会一起倒放。这是本项目一贯的做法：
 *   凡是「跟着滚动走的一次性揭示」，都挂在同一条轴上，绝不另起。
 *
 * · **常驻循环**（打字点跳动 / 高光扫过 / 光晕呼吸）由本文件的 `ProcessVisual`
 *   自己管，靠 `live` 开关启停。循环是**连续量**，挂 scrub 轴会变成
 *   「滚一下抖一下」；而且滚到别的步骤时必须停 —— 三块视觉同时跑循环是白烧 CPU。
 *
 * ⚠️ 两套动效**不能碰同一批元素的同一个属性**。目前的分工：
 *      入场 → 气泡 / 长条 / 折线 / 圆点 / 面积 / 数字
 *      循环 → 打字点 / 高光带 / 光晕
 *   元素互不相交。要加新动效时先确认这一点。
 *
 * ⚠️ 所有「初始态」都来自 GSAP 的 `from` / `fromTo`，**不写进 CSS**：
 *    reduced-motion 下时间轴根本不建，视觉必须原样完整呈现（渐进增强）。
 *    唯一的例外是 `.process-trend__halo` 的 `opacity: 0` —— 它不承载信息，
 *    GSAP 不在时当它不存在即可。
 *
 * ── 分组的写法 ─────────────────────────────────────────────────────────────
 * 用 `data-vis` **属性**而不是类名来标记「这块要动、怎么动」：
 * 类名是给样式用的，属性是给行为用的。混在一起的话，改一次样式就会静默改掉动画。
 * 分组清单见 `landing-process-visual-motion.ts`。
 *
 * ⚠️ 入场驱动（`enterProcessVisual`）刻意放在**另一个文件**：`react-refresh`
 *    不允许一个文件同时导出组件和普通函数（那样 Fast Refresh 会失效）。
 */

/* ══ 步骤 01：对话示意 ═══════════════════════════════════════════════════ */

/**
 * 三段对话 + 一行「正在输入」。
 *
 * ⚠️ 气泡的 `origin-*`（Tailwind 类）不是装饰：**从发送方向那个角弹出**是
 *    iMessage 那套手感的核心。从中心放大只会像「一个方块在呼吸」。
 *    驱动函数会把计算后的 `transform-origin` 显式写进 tween（不指望 GSAP 去读 CSS）。
 *
 * ⚠️ 「正在输入」放在**最后**而不是中间：放中间就得做「打字 → 气泡替换掉它」
 *    的两段式编排，而那行点子的常驻循环就没地方挂了。放最后既真实
 *    （AI 正在回复最新一句），又让循环有个稳定的宿主。
 */
function ChatPreview() {
  return (
    <div className="flex flex-col gap-2.5" aria-hidden>
      <p
        data-vis="pop"
        className="process-chat__bubble--out ml-auto w-[80%] origin-bottom-right rounded-[var(--radius-bubble)] bg-[color:var(--surface-bg-hover)] px-3.5 py-2.5 text-token-chat-bubble leading-[1.65] text-[color:var(--text-primary)]"
      >
        最近总是睡不好，白天也没精神
      </p>
      <p
        data-vis="pop"
        className="process-chat__bubble--in w-[90%] origin-bottom-left rounded-[var(--radius-bubble-ai)] border border-border bg-card px-3.5 py-2.5 text-token-chat-bubble leading-[1.65] text-[color:var(--text-secondary)]"
      >
        听起来这段时间挺消耗的。这种状态大概持续多久了？
      </p>
      <p
        data-vis="pop"
        className="process-chat__bubble--out ml-auto w-[62%] origin-bottom-right rounded-[var(--radius-bubble)] bg-[color:var(--surface-bg-hover)] px-3.5 py-2.5 text-token-chat-bubble leading-[1.65] text-[color:var(--text-primary)]"
      >
        差不多两三周了
      </p>
      <span data-vis="pop" className="process-chat__typing origin-bottom-left">
        <span className="process-chat__dot" />
        <span className="process-chat__dot" />
        <span className="process-chat__dot" />
      </span>
    </div>
  );
}

/* ══ 步骤 02：量表结果示意 ═══════════════════════════════════════════════ */

/**
 * 分数 + 长条 + 风险徽标。
 *
 * ⚠️ 数字是**滚动出来的**（0 → 6），不是直接显示 6。做法和特性卡那四张图一致：
 *    拿一个代理对象 `onUpdate` 写 `textContent`。这个副作用**不在 GSAP 的 revert
 *    范围内**（revert 只还原它自己动过的属性值），所以 `enterProcessVisual`
 *    必须把原值写回去 —— 见它返回的那个清理函数。
 *
 * ⚠️ 长条用 `scaleX` 而不是改 `width`：`width` 会触发逐帧重排，
 *    而 `scaleX` 走合成层；并且 `scaleX: 0` 的中间帧不会像 `width: 0` 那样
 *    把 `border-radius` 压成一条竖线。
 */
function ScorePreview() {
  return (
    <div aria-hidden>
      <div className="flex items-baseline gap-2">
        <span
          data-vis="count pop"
          data-count-to="6"
          className="font-content origin-bottom-left text-token-display-score font-medium leading-none tabular-nums text-[color:var(--text-primary)]"
        >
          6
        </span>
        <span className="text-token-meta text-[color:var(--text-tertiary)]">/ 27 分</span>
      </div>

      <div className="mt-5 h-2 w-full overflow-hidden rounded-[var(--radius-pill)] bg-[color:var(--surface-bg-hover)]">
        <div data-vis="grow" className="process-score__fill">
          <span className="process-score__shimmer" />
        </div>
      </div>

      {/* 四等分刻度：给「6 / 27」一个参照，不然一根孤零零的短条读不出量感。 */}
      <div data-vis="fade" className="process-score__ticks" />

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span
          data-vis="pop"
          className="inline-flex origin-bottom-left items-center gap-1.5 rounded-[var(--radius-pill)] px-3 py-1.5 text-token-meta font-medium"
          style={{
            backgroundColor: 'color-mix(in oklab, var(--severity-low) 18%, transparent)',
            color: 'var(--severity-low-ink)',
          }}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          低风险
        </span>
        <span className="text-token-meta text-[color:var(--text-tertiary)]">PHQ-9 · 抑郁筛查</span>
      </div>
    </div>
  );
}

/* ══ 步骤 03：趋势示意 ═══════════════════════════════════════════════════ */

/** 七个打卡点（与特性卡的趋势图同族，但这条是「缓慢上行」的示意，不是真实数据）。 */
const TREND_POINTS: ReadonlyArray<readonly [number, number]> = [
  [6, 74],
  [44, 66],
  [82, 70],
  [120, 52],
  [158, 44],
  [196, 32],
  [234, 24],
];

const TREND_LAST = TREND_POINTS[TREND_POINTS.length - 1];

/**
 * 折线 + 面积 + 七个点。
 *
 * ⚠️ 面积**不是**和折线一起 `fade`：它得从基线 `scaleY: 0` **立起来**
 *    （`transformOrigin: '50% 100%'`）。这一条和特性卡里的做法一致 ——
 *    「面积从地里长出来、折线在上面画」比「整块一起淡入」有说服力得多。
 *
 * ⚠️ 圆点的 `transform-origin` 由驱动函数显式给 `50% 50%`，见 `enterProcessVisual`
 *    里的说明（SVG 的百分比原点默认按整个 viewBox 解析，不是按元素自己）。
 */
function TrendPreview() {
  const line = TREND_POINTS.map(([x, y]) => `${x},${y}`).join(' ');
  // 面积 = 折线 + 右下角 + 左下角，闭合成一条贴着基线的多边形。
  const area = `0,100 ${line} 240,100`;
  const [lastX, lastY] = TREND_LAST;

  return (
    <svg
      viewBox="0 0 240 100"
      className="w-full"
      role="img"
      aria-label="近七次情绪打卡的整体趋势示意：缓慢上行"
    >
      <defs>
        <linearGradient id="process-trend-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--severity-low)" stopOpacity="0.3" />
          <stop offset="100%" stopColor="var(--severity-low)" stopOpacity="0" />
        </linearGradient>
      </defs>

      <g data-vis="fade" className="process-trend__grid">
        {[26, 50, 74].map((y) => (
          <line key={y} x1="0" y1={y} x2="240" y2={y} />
        ))}
      </g>

      <polygon data-vis="rise" className="process-trend__area" points={area} fill="url(#process-trend-fill)" />
      <polyline data-vis="draw" className="process-trend__line" points={line} />

      {TREND_POINTS.map(([x, y]) => (
        <circle key={`${x}-${y}`} data-vis="pop" className="process-trend__dot" cx={x} cy={y} r="3" />
      ))}

      {/* 末点的呼吸光晕：常驻循环放大淡出，是这一屏唯一的「一直在动」的东西。 */}
      <circle className="process-trend__halo" cx={lastX} cy={lastY} r="3" />
    </svg>
  );
}

/* ══ 组件：渲染 + 常驻循环 ═══════════════════════════════════════════════ */

export type ProcessVisualKind = 'talk' | 'assess' | 'track';

/**
 * 三块视觉的统一宿主。
 *
 * `live` = 「这个步骤现在是当前步骤」—— 只用来启停常驻循环。
 * 入场**不**看它（入场由父组件的时间轴驱动，看的是滚动位置）。
 */
export function ProcessVisual({ kind, live }: { kind: ProcessVisualKind; live: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const loopsRef = useRef<gsap.core.Animation[]>([]);
  const { prefersReducedMotion } = useMotionPreferences();

  useGSAP(
    () => {
      const root = ref.current;
      if (prefersReducedMotion || !root) return;

      const loops: gsap.core.Animation[] = [];

      if (kind === 'talk') {
        const dots = gsap.utils.toArray<HTMLElement>('.process-chat__dot', root);
        if (dots.length) {
          loops.push(
            gsap.to(dots, {
              y: -3,
              duration: LANDING_LOOP_SEC.bob,
              repeat: -1,
              yoyo: true,
              ease: SCROLL_EASE.drift,
              stagger: 0.13,
              paused: true,
            }),
          );
        }
      }

      if (kind === 'assess') {
        const shimmer = root.querySelector('.process-score__shimmer');
        if (shimmer) {
          loops.push(
            gsap.fromTo(
              shimmer,
              { xPercent: -120 },
              {
                xPercent: 380,
                duration: LANDING_LOOP_SEC.pulse,
                repeat: -1,
                // 扫 1.9s + 停 1.1s = **3.0s 周期**（占空比 63%）。
                // 原来停 1.7s（周期 3.6s、占空比 53%）—— 空档几乎和扫的时间一样长，
                // 读起来像「高光卡住了」而不是「在扫」。
                repeatDelay: LANDING_LOOP_SEC.gap,
                ease: SCROLL_EASE.drift,
                paused: true,
                // ⚠️ 不带这句的话，循环建好的一瞬间就把 `xPercent` 写进 -120，
                //    而入场那会儿长条还是 `scaleX: 0` —— 结果就是「高光带先在原地闪一下」。
                immediateRender: false,
              },
            ),
          );
        }
      }

      if (kind === 'track') {
        const halo = root.querySelector('.process-trend__halo');
        if (halo) {
          loops.push(
            gsap.fromTo(
              halo,
              { scale: 0.7, opacity: 0.5, transformOrigin: '50% 50%' },
              {
                scale: 2.8,
                opacity: 0,
                duration: LANDING_LOOP_SEC.pulse,
                repeat: -1,
                ease: SCROLL_EASE.drift,
                paused: true,
                immediateRender: false,
              },
            ),
          );
        }
      }

      loopsRef.current = loops;
      return () => {
        loops.forEach((animation) => animation.kill());
        loopsRef.current = [];
      };
    },
    { scope: ref, dependencies: [kind, prefersReducedMotion], revertOnUpdate: true },
  );

  // ⚠️ 用 `useEffect` 而不是在渲染里判 —— `useGSAP` 内部是 layout effect，
  //    它一定先跑完（`loopsRef` 已填好），这里的顺序是有保证的。
  useEffect(() => {
    loopsRef.current.forEach((animation) => (live ? animation.play() : animation.pause()));
  }, [live]);

  return (
    <div ref={ref}>
      {kind === 'talk' ? <ChatPreview /> : kind === 'assess' ? <ScorePreview /> : <TrendPreview />}
    </div>
  );
}

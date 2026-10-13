import { useRef, useState } from 'react';

import { gsap, SCROLL_EASE, SplitText, useGSAP } from '@/lib/landing-scroll';
import { cn } from '@/lib/utils';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

import './landing-process.css';

/**
 * 落地页 · 「三步开始」段落（整屏滚动叙事）。
 *
 * ── 方案沿革（改前必读）────────────────────────────────────────────────────
 * v1（Aceternity `StickyScrollReveal`）：左列步骤走正常文档流、右列 `position: sticky`
 *    吸顶，每步 `min-h-[58vh]`。问题是**每个概念点的滚动区域只有半屏多一点** ——
 *    滚起来像「一眼扫过」，还没进入状态就翻到下一步了。
 * v2（当前）**一屏一个概念点**：用 GSAP `ScrollTrigger` 把整个舞台 `pin` 住，
 *    桌面滚动 3 屏，内部三个概念点按滚动进度依次交叉淡入淡出。
 *    对齐用户给的标准：「像最后那段深色页一样，一个概念点占一整个 page」。
 *
 * ── 为什么不用 CSS `sticky` 凑合（技术选型，别改回去）──────────────────────
 * `sticky` 只能做到「右边不动、左边滚」，做不到**把一屏钉住再让内部时间轴走完**；
 * 而且它没法把「进度」暴露出来驱动进度轨和序号。`pin + scrub` 是唯一能同时拿到
 * 「钉住」和「进度」的方案。
 *
 * ── 与 GSAP 的分工 ────────────────────────────────────────────────────────
 * · 「初始隐藏第 2、3 个概念点」写在 CSS 的 `.process-stage--animated` 下（渐进增强，
 *   GSAP 没跑时三个概念点必须全部可见，见 CSS 顶部说明）。
 * · 「什么时候显示哪个」全部交给 GSAP 的时间轴 —— 这里**不写 React 状态驱动显隐**，
 *   否则 scrub 会变成一帧一帧的 setState。
 * · `active` 这个 state **只服务底部那个 `01 / 03` 计数器**，一个概念点切换才更新一次。
 *
 * ⚠️ reduced-motion 下不建时间轴、不 pin，退回 CSS 的静态流式版式（三个概念点顺排）。
 *
 * ⚠️ 本组件的**任何祖先都不能有 `overflow: hidden`**：GSAP 的 pin 会把它变成
 *    `position: fixed`，祖先的裁剪会把它切掉。（落地页 Hero 根节点就带 `overflow-hidden`，
 *    所以本段必须挂在 Hero 的**兄弟位**。）
 *
 * ── 文字出入场（2026-10-13）────────────────────────────────────────────────
 * 原来整块 `.process-step` 一起 `y ±36` 淡入淡出，读起来像「翻 PPT」。
 * 现在**按零件错落进出**：序号弹入 → 标题**逐字从遮罩里滑上来** → 描述**逐字成波浮现**
 * → 右侧面板轻微上浮。出场是入场的镜像（字往遮罩上方退走），所以滚回去也成立。
 *
 * ⚠️ 位移单位的选择不是随意的：
 *   · 标题用 `yPercent`（配合 SplitText 的 `mask: 'chars'`，每个字有自己的遮罩，
 *     `yPercent: 118` 刚好整字藏在遮罩外）。
 *   · 描述用**像素** `y: 12`（没有 mask，像素位移在换行时不会把字顶出容器）。
 *   · 序号/面板用像素。
 * ⚠️ 描述也拆 `chars` 而不是 `lines`：`lines` 的分割结果绑定当时的宽度，窗口一改宽度
 *    行就错位（要修得配 `autoSplit` 重建整条时间轴）；`chars` 是 inline 级别的元素，
 *    宽度变了自然重排，天然抗 resize。
 */

/* ── 步骤 01 的视觉：对话示意 ───────────────────────────────── */
function ChatPreview() {
  return (
    <div className="space-y-2.5" aria-hidden>
      <div className="ml-auto w-[80%] rounded-[var(--radius-bubble)] bg-[color:var(--surface-bg-hover)] px-3.5 py-2.5 text-token-chat-bubble leading-[1.65] text-[color:var(--text-primary)]">
        最近总是睡不好，白天也没精神
      </div>
      <div className="w-[90%] rounded-[var(--radius-bubble-ai)] border border-border bg-card px-3.5 py-2.5 text-token-chat-bubble leading-[1.65] text-[color:var(--text-secondary)]">
        听起来这段时间挺消耗的。这种状态大概持续多久了？
      </div>
      <div className="ml-auto w-[62%] rounded-[var(--radius-bubble)] bg-[color:var(--surface-bg-hover)] px-3.5 py-2.5 text-token-chat-bubble leading-[1.65] text-[color:var(--text-primary)]">
        差不多两三周了
      </div>
    </div>
  );
}

/* ── 步骤 02 的视觉：量表结果示意 ───────────────────────────── */
function ScorePreview() {
  return (
    <div aria-hidden>
      <div className="flex items-baseline gap-2">
        <span className="font-content text-token-display-score font-medium leading-none tabular-nums text-[color:var(--text-primary)]">
          6
        </span>
        <span className="text-token-meta text-[color:var(--text-tertiary)]">/ 27 分</span>
      </div>

      <div className="mt-5 h-2 w-full overflow-hidden rounded-[var(--radius-pill)] bg-[color:var(--surface-bg-hover)]">
        <div className="h-full w-[22%] rounded-[var(--radius-pill)] bg-[color:var(--severity-low)]" />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] px-3 py-1.5 text-token-meta font-medium"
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

/* ── 步骤 03 的视觉：趋势示意 ───────────────────────────────── */
const TREND_POINTS = '6,74 44,66 82,70 120,52 158,44 196,32 234,24';

function TrendPreview() {
  return (
    <svg
      viewBox="0 0 240 100"
      className="w-full"
      role="img"
      aria-label="近七次情绪打卡的整体趋势示意：缓慢上行"
    >
      {[26, 50, 74].map((y) => (
        <line
          key={y}
          x1="0"
          y1={y}
          x2="240"
          y2={y}
          stroke="var(--border-emphasis)"
          strokeWidth="1"
          strokeDasharray="3 5"
          opacity="0.7"
        />
      ))}
      <polyline
        points={TREND_POINTS}
        fill="none"
        stroke="var(--severity-low-ink)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {TREND_POINTS.split(' ').map((pair) => {
        const [x, y] = pair.split(',');
        return (
          <circle
            key={pair}
            cx={x}
            cy={y}
            r="3"
            fill="var(--severity-low-ink)"
            stroke="var(--card)"
            strokeWidth="1.5"
          />
        );
      })}
    </svg>
  );
}

const PROCESS_STEPS = [
  {
    id: 'talk',
    index: '01',
    title: '说出此刻的感受',
    description:
      '不用组织语言，也不用先想清楚。想到什么就说什么，它会顺着你的话往下问，而不是给你一份标准答案。',
    visual: <ChatPreview />,
  },
  {
    id: 'assess',
    index: '02',
    title: '用专业量表看清自己',
    description:
      '12 个心理学量表，一次 5 分钟。结果给出的是风险分层和下一步建议，而不是一个孤立、吓人的分数。',
    visual: <ScorePreview />,
  },
  {
    id: 'track',
    index: '03',
    title: '看见情绪的变化',
    description:
      '每次打卡和测评都会汇成趋势。你不需要记得三个月前的自己是什么样，图会替你记得。',
    visual: <TrendPreview />,
  },
];

/**
 * 一次交叉切换占用的时间轴长度。
 *
 * 时间轴 1 个单位 = 1 屏滚动距离（见下方 `end`），所以 `0.6` 表示
 * 「两个概念点的交接发生在 0.6 屏的滚动距离内」。
 */
const CROSS = 0.6;

/** 一个概念点里需要分别动起来的零件。 */
interface StepParts {
  root: HTMLElement;
  index: HTMLElement | null;
  titleChars: Element[];
  descChars: Element[];
  panel: HTMLElement | null;
}

/**
 * 入场：序号 → 标题逐字 → 面板 → 描述成波。
 *
 * `ease` 用 `SCROLL_EASE.settle`（power3.out）：这是**一次性播完的揭示**，不是跟着
 * 滚动位置走的连续量（进度轨那种才用 `linear`）。out 型缓动让字「一进来就快到位、
 * 尾巴轻轻收住」，是「灵动」的来源；换成 `linear` 会变成匀速飘，反而呆。
 * 「错落」交给 `stagger`，「手感」交给 `ease`，两者不要混。
 */
function enterStep(timeline: gsap.core.Timeline, parts: StepParts, at: number) {
  const { index, titleChars, descChars, panel } = parts;

  if (index) {
    timeline.fromTo(
      index,
      { autoAlpha: 0, y: 16, scale: 0.84 },
      { autoAlpha: 1, y: 0, scale: 1, duration: 0.3, ease: SCROLL_EASE.settle },
      at,
    );
  }
  if (titleChars.length) {
    timeline.fromTo(
      titleChars,
      { yPercent: 118 },
      { yPercent: 0, duration: 0.44, ease: SCROLL_EASE.settle, stagger: 0.018 },
      at + 0.04,
    );
  }
  if (panel) {
    timeline.fromTo(
      panel,
      { autoAlpha: 0, y: 28, scale: 0.975 },
      { autoAlpha: 1, y: 0, scale: 1, duration: 0.46, ease: SCROLL_EASE.settle },
      at + 0.08,
    );
  }
  if (descChars.length) {
    timeline.fromTo(
      descChars,
      { autoAlpha: 0, y: 12 },
      { autoAlpha: 1, y: 0, duration: 0.26, ease: SCROLL_EASE.settle, stagger: 0.0022 },
      at + 0.22,
    );
  }
}

/** 出场：入场的镜像，方向朝上、节奏更紧（离场要比入场快才有「被带走」的感觉）。 */
function exitStep(timeline: gsap.core.Timeline, parts: StepParts, at: number) {
  const { index, titleChars, descChars, panel } = parts;

  if (index) {
    timeline.to(index, { autoAlpha: 0, y: -14, duration: 0.24, ease: SCROLL_EASE.cross }, at);
  }
  if (titleChars.length) {
    timeline.to(
      titleChars,
      { yPercent: -118, duration: 0.34, ease: SCROLL_EASE.cross, stagger: 0.012 },
      at,
    );
  }
  if (descChars.length) {
    timeline.to(
      descChars,
      { autoAlpha: 0, y: -10, duration: 0.2, ease: SCROLL_EASE.cross, stagger: 0.0012 },
      at,
    );
  }
  if (panel) {
    timeline.to(panel, { autoAlpha: 0, y: -24, duration: 0.4, ease: SCROLL_EASE.cross }, at);
  }
}

export function LandingProcess() {
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  /** 只在「跨过概念点边界」时更新，不是每帧。 */
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const { prefersReducedMotion } = useMotionPreferences();
  const animated = !prefersReducedMotion;

  useGSAP(
    () => {
      const stage = stageRef.current;
      if (!animated || !stage) return;

      const steps = gsap.utils.toArray<HTMLElement>('.process-step', stage);
      const fills = gsap.utils.toArray<HTMLElement>('.process-rail__fill', stage);
      const count = steps.length;
      if (count < 2) return;

      gsap.set(fills, { scaleX: 0 });

      // ── 把文字拆成零件 ──────────────────────────────────────────────
      // ⚠️ SplitText 会真改 DOM，cleanup 里必须 `revert()`（见文件末尾 return）。
      // ⚠️ `aria` 默认 'auto'：会给被拆的元素加 aria-label、把碎片标 aria-hidden，
      //    所以读屏仍读到完整句子，不会变成「一个字一个字念」。
      const splits: SplitText[] = [];
      const parts: StepParts[] = steps.map((step) => {
        const titleEl = step.querySelector<HTMLElement>('.process-step__title');
        const descEl = step.querySelector<HTMLElement>('.process-step__desc');
        const titleSplit = titleEl
          ? new SplitText(titleEl, { type: 'chars', mask: 'chars', charsClass: 'process-step__char' })
          : null;
        const descSplit = descEl
          ? new SplitText(descEl, { type: 'chars', charsClass: 'process-step__char' })
          : null;
        if (titleSplit) splits.push(titleSplit);
        if (descSplit) splits.push(descSplit);

        return {
          root: step,
          index: step.querySelector<HTMLElement>('.process-step__index'),
          titleChars: titleSplit ? titleSplit.chars : [],
          descChars: descSplit ? descSplit.chars : [],
          panel: step.querySelector<HTMLElement>('.process-visual-panel'),
        };
      });

      const timeline = gsap.timeline({
        defaults: { ease: SCROLL_EASE.cross, duration: 0.6 },
        scrollTrigger: {
          trigger: stage,
          start: 'top top',
          // 一个概念点 = 一屏的滚动距离（用函数形式，视口变化时 refresh 会重算）
          end: () => `+=${window.innerHeight * count}`,
          pin: true,
          // scrub 给 1s 的追赶时间：滚动停下的瞬间动画还会「滑」一小段才落定，
          // 这正是「曲线流畅」的来源；给 0 会与手指严格同步，反而显得生硬。
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const next = Math.min(count - 1, Math.floor(self.progress * count));
            if (next !== activeRef.current) {
              activeRef.current = next;
              setActive(next);
            }
          },
        },
      });

      // 进度轨：第 i 段在第 i 屏的滚动区间内被填满（线性，与滚动严格同步）
      fills.forEach((fill, index) => {
        timeline.to(fill, { scaleX: 1, duration: 1, ease: SCROLL_EASE.linear }, index);
      });

      // 交叉切换发生在两屏的交界处（时间轴第 k 个单位）
      for (let k = 1; k < count; k++) {
        const at = k - 0.3;
        // 容器只做「可见性」的硬开关（`autoAlpha`）：真正的进出交给零件的错落动画。
        // 顺序很关键：先进场的那一步要先变可见，离场的那一步要等出场动画播完才隐藏，
        // 否则零件还没退场整块就被 visibility:hidden 抹掉了。
        timeline.set(parts[k].root, { autoAlpha: 1 }, at);
        exitStep(timeline, parts[k - 1], at);
        enterStep(timeline, parts[k], at);
        timeline.set(parts[k - 1].root, { autoAlpha: 0 }, at + CROSS);
      }

      // 把时间轴补满到 count 个单位，让「一屏 = 一步」严格 1:1 对齐。
      // 不补的话时间轴只有 count-0.7，三个概念点的切换点会挤在前 77% 的滚动距离里。
      const lastEnd = count - 1 - 0.3 + CROSS;
      timeline.to({ progress: 0 }, { progress: 1, duration: count - lastEnd, ease: SCROLL_EASE.linear }, lastEnd);

      // ── 第 1 个概念点的入场 ──────────────────────────────────────────
      // 它不在上面那条时间轴里：钉住之后时间轴起点就是「已经钉稳」，
      // 再往回 0.6 个单位就会挤掉「一屏 = 一步」的 1:1 对齐。
      // 改成挂在**舞台升入视口**的那段滚动上（`top bottom` → `top top`），
      // 于是「舞台升满屏」的那一刻刚好播完，接上钉住时的稳定态。
      const intro = gsap.timeline({
        scrollTrigger: {
          trigger: stage,
          start: 'top bottom',
          end: 'top top',
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });
      enterStep(intro, parts[0], 0);
      // 尾巴：让入场在 `end` 之前收住，别把最后一帧压在钉住的那一刻。
      intro.to({}, { duration: 0.12 });

      return () => {
        intro.scrollTrigger?.kill();
        intro.kill();
        splits.forEach((split) => split.revert());
      };
    },
    { scope: rootRef, dependencies: [animated], revertOnUpdate: true },
  );

  return (
    <section
      ref={rootRef}
      className="relative w-full"
      aria-labelledby="landing-process-title"
    >
      <div ref={stageRef} className={cn('process-stage', animated && 'process-stage--animated')}>
        <div aria-hidden className="process-stage__texture" />
        <div aria-hidden className="process-stage__glow process-stage__glow--a" />
        <div aria-hidden className="process-stage__glow process-stage__glow--b" />

        <div className="process-stage__inner">
          <h2
            id="landing-process-title"
            className="process-stage__title max-w-[18em] text-token-display-metric font-content font-normal leading-[1.35] text-[color:var(--text-primary)]"
          >
            三步，开始和自己对话
          </h2>
          <p className="process-stage__lead text-token-body leading-[1.9]">
            不用一次说清所有事。从一句话开始，到一份量表，再到一条只属于你的曲线。
          </p>

          <div className="process-stage__body">
            {PROCESS_STEPS.map((step) => (
              <article className="process-step" key={step.id}>
                <div className="process-step__text">
                  <div className="flex items-baseline gap-3.5">
                    <span className="process-step__index" aria-hidden>
                      {step.index}
                    </span>
                    <h3 className="process-step__title text-token-display-step font-content font-normal text-[color:var(--text-primary)]">
                      {step.title}
                    </h3>
                  </div>
                  <p className="process-step__desc mt-6 max-w-[24em] text-token-display-step-body text-[color:var(--text-secondary)]">
                    {step.description}
                  </p>
                </div>

                <div className="process-step__visual">
                  <div className="process-visual-panel">
                    <span className="process-visual-panel__ghost" aria-hidden>
                      {step.index}
                    </span>
                    <div className="relative">{step.visual}</div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="process-rail" aria-hidden>
            <div className="process-rail__track">
              {PROCESS_STEPS.map((step) => (
                <span className="process-rail__seg" key={step.id}>
                  <span className="process-rail__fill" />
                </span>
              ))}
            </div>
            <span className="process-rail__counter">
              {String(active + 1).padStart(2, '0')} / {String(PROCESS_STEPS.length).padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default LandingProcess;

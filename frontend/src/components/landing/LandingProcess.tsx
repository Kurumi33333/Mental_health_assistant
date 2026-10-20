import { useRef, useState } from 'react';

import { gsap, SCROLL_EASE, SplitText, useGSAP } from '@/lib/landing-scroll';
import { cn } from '@/lib/utils';
import { landingAudio } from '@/lib/landing-audio';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { ProcessVisual, type ProcessVisualKind } from './LandingProcessVisuals';
import { enterProcessVisual } from './landing-process-visual-motion';
import { LANDING_SPAN } from './landing-motion';

import './landing-process.css';

/**
 * 落地页 · 「三步开始」段落。
 *
 * 2026-10-20：**不再 pin。** 之前的 pin + scrub 方案无论怎么加缓冲，「内容突然不动了 / 突然又动了」
 * 的速度阶跃都在，用户反馈「吸附很僵硬」。现在三个概念点是**正常文档流**里的三行：
 * 滚动全程保持原生流畅，每行滚到视口约 65% 时**按时间**播放入场（序号 → 标题逐字 → 面板 →
 * 描述成波 → 右侧视觉的气泡 / 长条 / 折线），播完即止，不随滚动倒放。
 * 气泡音效的触发时机也因此恰好是「用户看到它的那一刻」。
 *
 * ⚠️ 初始态全由 GSAP `fromTo` 的 immediateRender 写入；reduced-motion 下不建任何东西，内容原样可见。
 */


const PROCESS_STEPS: Array<{
  id: string;
  index: string;
  title: string;
  description: string;
  kind: ProcessVisualKind;
}> = [
  {
    id: 'talk',
    index: '01',
    title: '说出此刻的感受',
    description:
      '不用组织语言，也不用先想清楚。想到什么就说什么，它会顺着你的话往下问，而不是给你一份标准答案。',
    kind: 'talk',
  },
  {
    id: 'assess',
    index: '02',
    title: '用专业量表看清自己',
    description:
      '12 个心理学量表，一次 5 分钟。结果给出的是风险分层和下一步建议，而不是一个孤立、吓人的分数。',
    kind: 'assess',
  },
  {
    id: 'track',
    index: '03',
    title: '看见情绪的变化',
    description:
      '每次打卡和测评都会汇成趋势。你不需要记得三个月前的自己是什么样，图会替你记得。',
    kind: 'track',
  },
];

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
 *
 * ⚠️ 这里用 out 是**有前提**的：每段入场只占 0.34–0.46 屏，而它所在的交叉窗口是
 *    `CROSS`(0.6) 屏 —— 窗口的另一半给了上一步的出场。没有独占窗口，所以不会有
 *    「前半屏就长完、后半屏干等」的空白。page3 每张图独占半屏槽位，那边就必须用
 *    对称的 `cross`。判据是**有没有独占窗口**，不是「在不在 scrub 上」。
 */
function enterStep(timeline: gsap.core.Timeline, parts: StepParts, at: number) {
  const { index, titleChars, descChars, panel } = parts;

  if (index) {
    timeline.fromTo(
      index,
      { autoAlpha: 0, y: 16, scale: 0.84 },
      { autoAlpha: 1, y: 0, scale: 1, duration: LANDING_SPAN.short, ease: SCROLL_EASE.settle },
      at + 0.2,
    );
  }
  if (titleChars.length) {
    timeline.fromTo(
      titleChars,
      { yPercent: 118 },
      { yPercent: 0, duration: LANDING_SPAN.short, ease: SCROLL_EASE.settle, stagger: 0.018 },
      // 等上一步的标题字退出遮罩后再进，否则两行字会在同一位置叠在一起
      at + 0.26,
    );
  }
  if (panel) {
    timeline.fromTo(
      panel,
      { autoAlpha: 0, y: 28, scale: 0.975 },
      { autoAlpha: 1, y: 0, scale: 1, duration: LANDING_SPAN.base, ease: SCROLL_EASE.settle },
      at + 0.08,
    );
  }
  if (descChars.length) {
    timeline.fromTo(
      descChars,
      { autoAlpha: 0, y: 12 },
      { autoAlpha: 1, y: 0, duration: LANDING_SPAN.micro, ease: SCROLL_EASE.settle, stagger: 0.0022 },
      at + 0.4,
    );
  }
}

export function LandingProcess() {
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState<boolean[]>([false, false, false]);
  const { prefersReducedMotion } = useMotionPreferences();
  const animated = !prefersReducedMotion;

  useGSAP(
    () => {
      const stage = stageRef.current;
      if (!animated || !stage) return;

      const steps = gsap.utils.toArray<HTMLElement>('.process-step', stage);
      const splits: SplitText[] = [];
      const visualCleanups: Array<() => void> = [];

      steps.forEach((step, i) => {
        const titleEl = step.querySelector<HTMLElement>('.process-step__title');
        const descEl = step.querySelector<HTMLElement>('.process-step__desc');
        const titleSplit = titleEl
          ? new SplitText(titleEl, { type: 'chars', mask: 'chars', charsClass: 'process-step__char' })
          : null;
        const descSplit = descEl ? new SplitText(descEl, { type: 'chars', charsClass: 'process-step__char' }) : null;
        if (titleSplit) splits.push(titleSplit);
        if (descSplit) splits.push(descSplit);

        const parts: StepParts = {
          root: step,
          index: step.querySelector<HTMLElement>('.process-step__index'),
          titleChars: titleSplit ? titleSplit.chars : [],
          descChars: descSplit ? descSplit.chars : [],
          panel: step.querySelector<HTMLElement>('.process-visual-panel'),
        };

        const tl = gsap.timeline({ paused: true });
        enterStep(tl, parts, 0);
        visualCleanups.push(enterProcessVisual(tl, parts.panel, 0.34));
        tl.timeScale(1.15);

        gsap.timeline({
          scrollTrigger: {
            trigger: step,
            start: 'top 68%',
            onEnter: () => {
              landingAudio.whoosh(i);
              tl.play();
            },
            // 可逆：滚回这一行上方就倒放，再次滚入重新播放
            onLeaveBack: () => tl.reverse(),
          },
        });
        // 常驻循环（打字点 / 高光 / 光晕）只在该行靠近视口时运行
        gsap.timeline({
          scrollTrigger: {
            trigger: step,
            start: 'top bottom',
            end: 'bottom top',
            onToggle: (self) => setLive((prev) => prev.map((v, k) => (k === i ? self.isActive : v))),
          },
        });
      });

      return () => {
        splits.forEach((split) => split.revert());
        visualCleanups.forEach((cleanup) => cleanup());
      };
    },
    { scope: rootRef, dependencies: [animated], revertOnUpdate: true },
  );

  return (
    <section
      id="landing-process"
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
            className="process-stage__title max-w-[18em] text-token-display-hero font-content font-normal leading-[1.25] text-[color:var(--text-primary)]"
          >
            三步，开始和自己对话
          </h2>
          <p className="process-stage__lead text-token-body leading-[1.9]">
            不用一次说清所有事。从一句话开始，到一份量表，再到一条只属于你的曲线。
          </p>

          <div className="process-stage__body">
            {PROCESS_STEPS.map((step, index) => (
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
                    <span data-vis="fade" className="process-visual-panel__ghost" aria-hidden>
                      {step.index}
                    </span>
                    {/* `live` 只用来启停常驻循环（打字点 / 高光带 / 光晕）；
                        入场由上面那条滚动时间轴驱动，不看这个布尔值。 */}
                    <ProcessVisual kind={step.kind} live={live[index]} />
                  </div>
                </div>
              </article>
            ))}
          </div>

        </div>
      </div>
    </section>
  );
}

export default LandingProcess;

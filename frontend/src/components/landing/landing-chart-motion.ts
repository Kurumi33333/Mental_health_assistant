import { type RefObject } from 'react';

import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { SCROLL_EASE, ScrollTrigger, gsap, useGSAP } from '@/lib/landing-scroll';

/**
 * 落地页 · 图表动效的统一入口（2026-10-13）。
 *
 * 四张图（记忆累积 / 本地存储 / 量表分层 / 三源汇流）各写各的建轴函数，
 * 但**播放时机、循环生命周期、数字还原**这三件事由本文件统一管，理由：
 *
 * ── ① 入场：进视口才播，且只播一次 ────────────────────────────────────────
 *   图表在页面很靠下的位置，一挂载就播等于用户永远看不到。用 `once: true` 的
 *   ScrollTrigger 挂 `onEnter`，而不是 `toggleActions` —— 反复进出视口来回播
 *   会让人觉得「这图在闪」。
 *
 * ── ② 常驻循环：离视口必须暂停 ────────────────────────────────────────────
 *   光点呼吸 / 虚线流动 / 高光扫过这类 `-1` 循环，滚走了还在跑就是白烧 CPU
 *   （四张图 × 若干个循环，笔记本风扇会响）。第二个 ScrollTrigger 只负责
 *   `onToggle` play/pause。⚠️ 循环还要**等入场播到七成**再起步，
 *   否则「线还没画完，光点已经在闪」。
 *   ⚠️ 循环一律要带 `immediateRender: false`：`fromTo` 默认**立刻**写入起始值，
 *   而循环是在入场轴建好之后才建的 —— 不关掉的话，「画出来」那条 tween 刚设好的
 *   `stroke-dashoffset: 全长`会被循环的 `0px` 当场覆盖，图一进场就是画完的样子。
 *
 * ── ③ 数字滚动：cleanup 必须把 DOM 文本还原成 React 渲染的原值 ────────────
 *   计数是拿一个代理对象 `onUpdate` 写 `textContent` 做的 —— 这个副作用
 *   **不在 GSAP 的 revert 里**（revert 只还原它自己动过的属性值）。
 *   不还原的话，切到 reduced-motion 重建时数字会停在半路的 47%。
 *   ⚠️ 所以这里用一个 `alive` 闭包标志：cleanup 先置 false（挡住 revert 可能
 *   触发的 onUpdate），再把原值写回去。顺序不能反。
 *
 * ⚠️ reduced-motion 下整个函数直接 return：初始状态来自 `from`/`fromTo`
 *    而不是 CSS，不执行就等于图表原样呈现，不会留下一堆半透明零件。
 */

/** 入场默认触发点：图露出一大半就开始播（等整卡进视口会显得迟）。 */
const DEFAULT_START = 'top 82%';

interface CountOptions {
  /** 小数位，默认 0。 */
  decimals?: number;
  /** 后缀（如 `%`），默认空。 */
  suffix?: string;
  duration?: number;
  /** 在时间轴上的起点（秒），默认 0。 */
  at?: number;
}

interface DrawOptions {
  duration: number;
  at?: number;
  /** 多目标之间的错落（秒）。 */
  stagger?: number;
  ease?: string;
}

export interface ChartMotionContext {
  /** 图表根（`.feature-chart`），所有选择器都在它下面找。 */
  root: HTMLElement;
  /** 入场时间轴。调用方只管往里塞，播放由 hook 接管。 */
  tl: gsap.core.Timeline;
  /** 在 `root` 内按选择器取元素。 */
  q: (selector: string) => Element[];
  /** 把一条路径「画」出来（`stroke-dashoffset` 位移）。 */
  draw: (targets: Element[], options: DrawOptions) => void;
  /** 数字滚动。 */
  count: (el: Element | null | undefined, to: number, options?: CountOptions) => void;
  /** 注册常驻循环（会被统一暂停 / 播放）。 */
  loop: (animation: gsap.core.Animation) => void;
}

interface ChartMotionOptions {
  /** 覆盖入场触发点。 */
  start?: string;
  /** 指针进入卡片时重播入场。默认开（趋势图自己有 pointer 读数，应传 false）。 */
  replayOnHover?: boolean;
}

/** 计数前的原始文本。GSAP 的 revert 管不到 `textContent`，只能自己存。 */
const COUNT_ORIGINALS = new WeakMap<Element, string>();

export function useChartMotion(
  scope: RefObject<HTMLElement | null>,
  build: (context: ChartMotionContext) => void,
  ready: boolean,
  options: ChartMotionOptions = {},
) {
  const { prefersReducedMotion } = useMotionPreferences();

  useGSAP(
    () => {
      const root = scope.current;
      if (prefersReducedMotion || !ready || !root) return;

      const state = { alive: true };
      const loops: gsap.core.Animation[] = [];
      const tl = gsap.timeline({ paused: true, defaults: { ease: SCROLL_EASE.settle } });

      const count = (el: Element | null | undefined, to: number, o: CountOptions = {}) => {
        if (!el) return;
        const decimals = o.decimals ?? 0;
        const suffix = o.suffix ?? '';
        const proxy = { value: 0 };
        if (!COUNT_ORIGINALS.has(el)) COUNT_ORIGINALS.set(el, el.textContent ?? '');
        el.setAttribute('data-chart-count', '');
        tl.to(
          proxy,
          {
            value: to,
            duration: o.duration ?? 1.1,
            ease: 'power2.out',
            onUpdate: () => {
              if (state.alive) el.textContent = proxy.value.toFixed(decimals) + suffix;
            },
            onComplete: () => {
              if (state.alive) el.textContent = to.toFixed(decimals) + suffix;
            },
          },
          o.at ?? 0,
        );
      };

      const draw = (targets: Element[], o: DrawOptions) => {
        targets.forEach((element, index) => {
          const geometry = element as SVGGeometryElement;
          // `<line>` / `<path>` 才有长度；拿到得是 0（还没排版）就跳过，别建空轴。
          if (typeof geometry.getTotalLength !== 'function') return;
          const length = geometry.getTotalLength();
          if (!length) return;
          tl.fromTo(
            element,
            { strokeDasharray: `${length}px`, strokeDashoffset: `${length}px` },
            { strokeDashoffset: '0px', duration: o.duration, ease: o.ease ?? 'power2.inOut' },
            (o.at ?? 0) + (o.stagger ?? 0) * index,
          );
        });
      };

      build({
        root,
        tl,
        q: (selector: string) => gsap.utils.toArray<Element>(selector, root),
        draw,
        count,
        loop: (animation) => {
          animation.pause();
          loops.push(animation);
        },
      });

      // 循环等入场播到七成再起步。⚠️ 用 `delay` 而不是 `delayedCall`：
      // delay 属于这条动画自身，`play(0)` 会重新走一遍，重播时也一致。
      loops.forEach((animation) => animation.delay(tl.duration() * 0.7));

      let entered = false;
      const play = () => {
        tl.play(0);
        loops.forEach((animation) => animation.play(0));
      };

      const enter = ScrollTrigger.create({
        trigger: root,
        start: options.start ?? DEFAULT_START,
        once: true,
        onEnter: () => {
          entered = true;
          play();
        },
      });

      // 只管循环的生命周期；入场还没发生过就别提前放行。
      const keep = ScrollTrigger.create({
        trigger: root,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => {
          if (!entered) return;
          loops.forEach((animation) => (self.isActive ? animation.play() : animation.pause()));
        },
      });

      const card = options.replayOnHover === false ? null : root.closest('.magic-bento__card');
      const replay = () => {
        // ⚠️ 只在上一次播完时才重播：播到一半被指针打断会看到「缩回一半再重来」。
        if (tl.progress() === 1) tl.timeScale(1.2).restart();
      };
      card?.addEventListener('pointerenter', replay);

      return () => {
        card?.removeEventListener('pointerenter', replay);
        enter.kill();
        keep.kill();
        state.alive = false;
        root.querySelectorAll('[data-chart-count]').forEach((element) => {
          const original = COUNT_ORIGINALS.get(element);
          if (original !== undefined) element.textContent = original;
        });
      };
    },
    { scope, dependencies: [ready, prefersReducedMotion], revertOnUpdate: true },
  );
}

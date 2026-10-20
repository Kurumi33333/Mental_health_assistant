import { type RefObject } from 'react';

import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { SCROLL_EASE, ScrollTrigger, gsap, useGSAP } from '@/lib/landing-scroll';
import { LANDING_SPAN } from './landing-motion';
import { type ChartAxisHandle } from './landing-chart-axis';

/**
 * 落地页 · 图表动效的统一入口（2026-10-13，2026-10-14 加 scrub 轴模式）。
 *
 * 四张图（记忆累积 / 本地存储 / 量表分层 / 三源汇流）各写各的建轴函数，
 * 但**播放时机、循环生命周期、数字还原**这三件事由本文件统一管。
 *
 * ── 两种模式（2026-10-14）──────────────────────────────────────────────────
 * · **独立模式**（默认，`attach` 不给）：图在正常文档流里，自己建 ScrollTrigger，
 *   进视口播一次。适合「会真的滚进滚出视口」的场景。
 * · **轴模式**（`attach` 给了一个把手）：图在**被 pin 住的段落**里，整段不会滚出
 *   视口 —— 「进视口播一次」那套在这里根本不成立。改为把图自己的入场时间轴
 *   **挂到段落那条 scrub 轴上**（父组件用一条代理 tween 把 `tl.progress` 从 0 推到 1），
 *   于是「滚到哪张图、哪张图才长出来」，往回滚还会一起倒放。
 *   此时**指针悬停重播一律关掉** —— 重播和 scrub 会互相抢同一条时间轴。
 *
 * ── ① 入场 ────────────────────────────────────────────────────────────────
 *   独立模式用 `once: true` 的 ScrollTrigger 挂 `onEnter`，而不是 `toggleActions`
 *   —— 反复进出视口来回播会让人觉得「这图在闪」。
 *
 * ── ② 常驻循环：两个门同时成立才跑 ────────────────────────────────────────
 *   光点呼吸 / 虚线流动 / 高光扫过这类 `-1` 循环，滚走了还在跑就是白烧 CPU。
 *   · `loopsOn`：本图的入场已经播到七成（否则「线还没画完，光点已经在闪」）。
 *   · `live`：图现在真的在人眼前。
 *   ⚠️ 轴模式**不能**用 ScrollTrigger 判「在不在视口」：pin 期间图是 `position: fixed`
 *      的，`ScrollTrigger.refresh()` 一旦发生在 pin 中途，量到的 rect 是冻结值，
 *      算出来的 start/end 全错。所以改由**父组件**（pin 的持有者）通过把手通知。
 *   ⚠️ 循环一律要带 `immediateRender: false`：`fromTo` 默认**立刻**写入起始值，
 *      而循环是在入场轴建好之后才建的 —— 不关掉的话，「画出来」那条 tween 刚设好的
 *      `stroke-dashoffset: 全长` 会被循环的 `0px` 当场覆盖，图一进场就是画完的样子。
 *
 * ── ③ 数字滚动：cleanup 必须把 DOM 文本还原成 React 渲染的原值 ────────────
 *   计数是拿一个代理对象 `onUpdate` 写 `textContent` 做的 —— 这个副作用
 *   **不在 GSAP 的 revert 里**（revert 只还原它自己动过的属性值）。
 *   不还原的话，切到 reduced-motion 重建时数字会停在半路的 47%。
 *   ⚠️ 所以这里用一个 `alive` 闭包标志：cleanup 先置 false（挡住 revert 可能
 *   触发的 onUpdate），再把原值写回去。顺序不能反。
 *   ⚠️ 这个代理对象**只在轴模式/独立模式下都安全**，因为本条轴的 ScrollTrigger
 *      **不带 `invalidateOnRefresh`** —— 那句会让 refresh 时动画被归零渲染一次，
 *      代理对象不是 DOM 元素、不归渲染管线管，归零后就永久停在 0（见 `REFERENCE.md` §Z）。
 *      `LandingProcess` 那条轴带了那句，所以那边只能用原生 `textContent` + `snap`。
 *      这里不改的理由：数字**要带后缀**（`100%`），原生写法表达不了。
 *
 * ⚠️ reduced-motion 下整个函数直接 return：初始状态来自 `from`/`fromTo`
 *    而不是 CSS，不执行就等于图表原样呈现，不会留下一堆半透明零件。
 */

/** 入场默认触发点：图露出一大半就开始播（等整卡进视口会显得迟）。 */
const DEFAULT_START = 'top 82%';

/** 入场播到几成才让常驻循环起步（`0.7` 是「主干已经成形」的经验值）。 */
const LOOP_AT = 0.7;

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
  /**
   * 画完之后把 `stroke-dasharray` **交还给 CSS**（读的是画之前那串值）。
   *
   * 「画出来」要的是整条实线（`dasharray` = 全长），「常驻流动」要的是 CSS 里
   * 那串短虚线 —— 两套值不能共存，画完必须换回来。需要这个的目前只有趋势图的
   * 三路来源线。
   *
   * ⚠️ **不能用 `clearProps` 交还** —— 这是个 GSAP 陷阱（2026-10-14 踩到）：
   *    `clearProps` 会在**建时间轴那一刻**就执行，位置参数、`immediateRender: false`、
   *    甚至把它放进 `to()` 而不是 `set()` 都拦不住（三种写法都试过，行为一致）。
   *    而「全长」这个值只出现在 `from` 里（`to` 只补间 `strokeDashoffset`），
   *    GSAP 对「只在 from 里出现的属性」只写一次、之后不再管理 —— 被清掉就再也
   *    没写回来。净效果是**这条线从第一帧起就是可见的虚线**，「依次画进来」整个失效。
   *    改成显式补间之后属性一直在 GSAP 手里，正着放、倒着放都成立。
   */
  handoffDash?: boolean;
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
  /** 覆盖入场触发点（仅独立模式有意义）。 */
  start?: string;
  /** 指针进入卡片时重播入场。默认开（趋势图自己有 pointer 读数，应传 false）。轴模式下强制关。 */
  replayOnHover?: boolean;
  /**
   * 段落 scrub 轴的把手。给了就进入**轴模式**：不再自建 ScrollTrigger，
   * 入场由父组件那条 pin 住的轴驱动（可倒放）。
   */
  attach?: ChartAxisHandle;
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
  const attach = options.attach;

  useGSAP(
    () => {
      const root = scope.current;
      if (prefersReducedMotion || !ready || !root) return;

      const state = { alive: true };
      const loops: gsap.core.Animation[] = [];
      const tl = gsap.timeline({
        paused: true,
        // ⚠️ 缓动**随模式变**，别图省事统一成 `settle`：
        //    · 独立模式是「进视口播一次」的一次性揭示，`settle`(`power3.out`) 的
        //      收尾刹车感正是要的（尾巴轻轻收住 = 灵动）。
        //    · 轴模式是**跟着滚动位置走**的连续量，`out` 会让「前半屏就把 87% 长完、
        //      后半屏几乎不动」—— 手感上就是「一下就长好了，然后干等下一张」。
        //      换成对称的 `cross`(`power2.inOut`)，每一段滚动距离的产出才均匀。
        //      （和项目里那条纪律一致：连续量用对称缓动，一次性揭示才用 out。）
        defaults: { ease: attach ? SCROLL_EASE.cross : SCROLL_EASE.settle },
      });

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
            duration: o.duration ?? LANDING_SPAN.sweep,
            // ⚠️ **不要**在这里写死 `ease`：那会绕过上面那条「模式相关默认缓动」，
            //    于是轴模式下的数字滚动变成 `power2.out` —— 前半屏就滚到 87%、
            //    后半屏干等（实测隐私环在轴半程已到 67%，对称曲线应当是 ~38%）。
            //    留空即继承 `defaults`，两种模式各自拿到对的曲线。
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
          const at = (o.at ?? 0) + (o.stagger ?? 0) * index;
          // ⚠️ 必须在建 `fromTo` **之前**读：`fromTo` 会立刻把内联 dasharray 写成
          //    「全长」（`immediateRender` 默认 true），之后 `getComputedStyle` 拿到的
          //    就是全长，而不是 CSS 里那串短虚线。
          const cssDash = o.handoffDash ? getComputedStyle(element).strokeDasharray : '';
          tl.fromTo(
            element,
            { strokeDasharray: `${length}px`, strokeDashoffset: `${length}px` },
            { strokeDashoffset: '0px', duration: o.duration, ease: o.ease ?? SCROLL_EASE.cross },
            at,
          );
          if (o.handoffDash) {
            // `to()` 的 `immediateRender` 默认就是 false —— 老老实实等播放头走到这里。
            // 时长给 0.01 而不是 0：零时长会被 GSAP 当成 `set()` 处理（见上面 `clearProps` 那段）。
            tl.to(element, { strokeDasharray: cssDash, duration: 0.01 }, at + o.duration);
          }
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

      /* ── 常驻循环的启停：两个门 ────────────────────────────────────────── */
      let loopsOn = false;
      let live = false;
      const syncLoops = () => {
        const run = loopsOn && live;
        loops.forEach((animation) => (run ? animation.play() : animation.pause()));
      };

      let enter: ScrollTrigger | null = null;
      let keep: ScrollTrigger | null = null;
      let card: Element | null = null;
      let replay: (() => void) | null = null;

      if (attach) {
        // 轴模式：入场由父组件的 scrub 轴驱动。
        const apply = (p: number) => {
          tl.progress(p);
          const on = p > LOOP_AT;
          if (on !== loopsOn) {
            loopsOn = on;
            syncLoops();
          }
        };
        const setLive = (next: boolean) => {
          live = next;
          syncLoops();
        };
        attach.apply = apply;
        attach.setLive = setLive;
        // ⚠️ 补位：本图会在父组件建轴之后重建一次（尺寸是异步测到的），
        //    而轴上的代理 tween 不会因此重播 —— 用把手记的最近状态立刻对齐，
        //    否则图会停在 progress 0，直到用户再滚一下才跟上。
        attach.apply(attach.last);
        attach.setLive(attach.live);
      } else {
        // 独立模式：循环等入场播到七成再起步。⚠️ 用 `delay` 而不是 `delayedCall`：
        // delay 属于这条动画自身，`play(0)` 会重新走一遍，重播时也一致。
        loops.forEach((animation) => animation.delay(tl.duration() * 0.7));

        enter = ScrollTrigger.create({
          trigger: root,
          start: options.start ?? DEFAULT_START,
          onEnter: () => {
            loopsOn = true;
            tl.play();
            loops.forEach((animation) => animation.play());
          },
          // 可逆：滚回触发点上方整张图倒放
          onLeaveBack: () => tl.reverse(),
        });

        // 只管循环的生命周期；入场还没发生过就别提前放行。
        keep = ScrollTrigger.create({
          trigger: root,
          start: 'top bottom',
          end: 'bottom top',
          onToggle: (self) => {
            live = self.isActive;
            syncLoops();
          },
        });

        if (options.replayOnHover !== false) {
          card = root.closest('.magic-bento__card');
          replay = () => {
            // ⚠️ 只在上一次播完时才重播：播到一半被指针打断会看到「缩回一半再重来」。
            if (tl.progress() === 1) tl.timeScale(1.2).restart();
          };
          card?.addEventListener('pointerenter', replay);
        }
      }

      return () => {
        if (card && replay) card.removeEventListener('pointerenter', replay);
        enter?.kill();
        keep?.kill();
        if (attach) {
          // 断开把手，避免父组件的代理 tween 继续驱动一条已经被 revert 的时间轴。
          attach.apply = () => {};
          attach.setLive = () => {};
        }
        state.alive = false;
        root.querySelectorAll('[data-chart-count]').forEach((element) => {
          const original = COUNT_ORIGINALS.get(element);
          if (original !== undefined) element.textContent = original;
        });
      };
    },
    { scope, dependencies: [ready, prefersReducedMotion, attach], revertOnUpdate: true },
  );
}

import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';

import '@/styles/landing-scroll.css';

/**
 * 落地页滚动层：**GSAP + ScrollTrigger + Lenis**。
 *
 * ── 为什么是这三件套（改前必读）────────────────────────────────────────────
 * · **Lenis** 负责「手感」。原生滚动是一格一格地跳，滚动驱动的动画就会跟着一格一格地跳；
 *   Lenis 把 wheel/touch 输入插值成连续的 `scrollY`，动画才谈得上「流畅」。
 *   它**不改写 DOM 结构**（不像老式 smooth-scroll 那样把 body 套一层 transform），
 *   所以 `position: fixed`（SplashCursor）与 `position: sticky` 都照常工作。
 * · **ScrollTrigger** 负责「把动画绑到滚动位置」（`scrub`），比 `useScroll` 多的是
 *   **pin**（把一屏钉住、用滚动推进内部时间轴）—— 落地页「三步」那段就靠它。
 * · **SplitText** 负责把标题拆成单字，做「滚到哪亮到哪」的逐字揭示。
 *   ⚠️ 它会**改动真实 DOM**（把文字包进 span），React 并不知道这件事，
 *   所以每次用完必须在 cleanup 里 `split.revert()` 还原，否则 React 后续 diff 会错位。
 * · **useGSAP** 负责 React 侧的清理（`gsap.context` + revert），不手写 revert。
 *
 * ── 与 Lenis 的对接（照官方推荐写法，别自创）──────────────────────────────
 *   `lenis.on('scroll', ScrollTrigger.update)` —— Lenis 每帧改了滚动位置就通知
 *   ScrollTrigger 重算，否则 ScrollTrigger 读到的还是上一次的位置。
 *   `gsap.ticker.add(t => lenis.raf(t * 1000))` —— 让 Lenis 跟着 GSAP 的**同一个**
 *   rAF 走，避免两套 rAF 互相错帧（错帧的典型症状是 pin 的时候画面抖）。
 *   `gsap.ticker.lagSmoothing(0)` —— 标签页切回来时 GSAP 默认会「补帧」，
 *   对滚动位置来说补帧 = 跳一大段，必须关掉。
 *
 * ⚠️ **reduced-motion 下整个滚动层都不启用**（Lenis 不创建、动画不建时间轴）。
 *    这是本项目的硬纪律：滚动劫持属于「非必要动效」。
 */

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

export { gsap, ScrollTrigger, SplitText, useGSAP };

/**
 * 滚动动效统一缓动。
 *
 * ⚠️ 别在调用点各写各的 `ease`：这几条各自对应一类运动，混用会让整页的「手感」散掉。
 * ⚠️ **`pop` / `settle` 这类 `out` 型曲线，不许用在 scrub 轴上。**
 *    scrub 轴上的量是「跟着滚动位置走的连续量」，`out` 会让「前半屏就把 87% 走完、
 *    后半屏几乎不动」，手感上就是「一下就长好了，然后干等下一张」。
 *    连续量用对称的 `cross` / `linear`，只有**一次性播完**（独立触发器、循环）才用 `out`。
 */
export const SCROLL_EASE = {
  /** 交叉淡入淡出 / 位移。两端慢、中段快，是「顺」的来源。 */
  cross: 'power2.inOut',
  /** 与滚动位置**严格同步**的量（视差、进度条）。用缓动会与手指脱节。 */
  linear: 'none',
  /** 单向入场落定。收尾长，有刹车感；只用于「一次性播完」的动画。 */
  settle: 'power3.out',
  /** 弹出（气泡 / 徽标 / 标签 / 提示点）：过冲一次再收住，就是那种「弹」的手感。 */
  pop: 'back.out(2.4)',
  /** 呼吸 / 流动（常驻循环）：两端对称、看不出「起点」，才像一直在呼吸而不是被触发。 */
  drift: 'sine.inOut',
} as const;

/**
 * `scrub` 的两档用法。
 *
 * ⚠️ **别全页都用 1。** `scrub` 是叠在 Lenis 之上的**第二条阻尼**：
 * · 对 **`pin` 住的段落轴**它是需要的 —— 滚动停下后动画还滑一小段才落定，
 *   这正是「一整段被推着走」的顺滑感来源，给 0 会与手指严格同步、显得生硬。
 * · 对 **与滚动严格同步的量**（视差、逐字揭示、进度条）它就是多余的拖尾 ——
 *   这些量本来就该「跟手」，再叠 1 秒会让人觉得**画面在追手指**。
 *   而且 Lenis 那一层（`duration: 1.15`）已经在做平滑了，第二层只会加迟滞。
 */
export const SCRUB = {
  /** 与滚动**严格同步**的量：视差、逐字揭示、进度条。跟手优先。 */
  sync: 0.5,
  /** `pin` 住的段落轴：需要阻尼。 */
  pinned: 1,
} as const;

/**
 * 挂上平滑滚动。只在落地页调用。
 *
 * @param enabled 传 `!prefersReducedMotion` —— reduced-motion 下不要创建 Lenis。
 */
export function useSmoothScroll(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    const lenis = new Lenis({
      // ⚠️ 必须 `autoRaf: false`：自己 rAF 的话会和 `gsap.ticker` 错帧。
      autoRaf: false,
      // ⚠️ `duration` 与 `easing` 是**成对**的：一旦同时给了，Lenis 就走「时间驱动」
      //    分支（`Animate` 里 `if (duration && easing) {…} else if (lerp) {…}`），
      //    **默认的 `lerp: 0.1` 会彻底失效**。想调惯性去改 `lerp` 不会有任何效果，
      //    要动的是下面这两个。
      duration: 1.15,
      // expo-out：115ms 走完 50% 路程、最后 1 秒只走 3% —— 前半「跟手」、后半「滑行」，
      // 这就是「惯性」的来源。
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      // Same-page cues (for example Hero → Process) use Lenis instead of a native jump.
      anchors: true,
      // 滚轮不放大：原生一格的行程就是一格。
      wheelMultiplier: 1,
      // ⚠️ 刻意**不设** `touchMultiplier`：`syncTouch` 默认 `false`，触摸端根本走不到
      //    Lenis 的 `scrollTo`（`onVirtualScroll` 里 `syncTouch && isTouch` 不成立就提前
      //    return，并标记 `isScrolling = 'native'`），用的是浏览器原生惯性。
      //    设了也不生效，只会让后来的人误以为触摸被接管了。
    });

    const syncScrollTrigger = () => ScrollTrigger.update();
    lenis.on('scroll', syncScrollTrigger);

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    // ⚠️ 必须关：默认的 lagSmoothing 会在标签页切回来时「补帧」，
    //    对滚动位置而言补帧就是跳一大段，pin 会直接错位。
    gsap.ticker.lagSmoothing(0);

    // 字体/图片落位后布局会变，ScrollTrigger 的位置需要重算一次。
    const refresh = () => ScrollTrigger.refresh();
    void document.fonts?.ready.then(refresh).catch(() => {});
    const refreshTimer = window.setTimeout(refresh, 600);

    return () => {
      window.clearTimeout(refreshTimer);
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      // `destroy()` 已清 class，这里再兜一次：中途异常退出时别把 html 留在 lenis 态。
      document.documentElement.classList.remove('lenis', 'lenis-smooth', 'lenis-stopped');
    };
  }, [enabled]);
}

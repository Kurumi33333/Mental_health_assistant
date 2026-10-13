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
 * ⚠️ 别在调用点各写各的 `ease`：这三条各自对应一类运动，混用会让整页的「手感」散掉。
 * · `cross`  —— 交叉淡入淡出 / 位移。两端慢、中段快，是「顺」的来源。
 * · `linear` —— 与滚动位置**严格同步**的量（视差、进度条）。用缓动会与手指脱节。
 * · `settle` —— 单向入场落定。收尾长，有刹车感；只用于「一次性播完」的动画。
 */
export const SCROLL_EASE = {
  cross: 'power2.inOut',
  linear: 'none',
  settle: 'power3.out',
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
      duration: 1.15,
      // Lenis 自带的那条 expo-out：起步快、收尾长 —— 「顺滑但不飘」的经典手感。
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.6,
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

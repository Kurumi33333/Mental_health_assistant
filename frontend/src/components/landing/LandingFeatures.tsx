import { useRef } from 'react';

import { MagicBento } from '@/components/ui/magic-bento';
import { gsap, SCROLL_EASE, SplitText, useGSAP } from '@/lib/landing-scroll';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

import { MemoryChart, PrivacyGauge, ScaleBars, TrendChart } from './LandingFeatureCharts';

/**
 * 落地页 · 特性网格。
 *
 * ── 方案沿革（改前必读）────────────────────────────────────────────────────
 * v1「纯色底纹方块 + 居中图标 + 点阵」→ 硬边色块像图片占位符。
 * v2「软径向水彩晕 + 手绘线稿」→ 好看，但**线稿不携带信息**，只能当装饰；
 *    宽卡上大片留白读起来像「没填满」。
 * v3（当前）**React Bits `MagicBento` 外壳 + 真图表**：
 *    · 外壳给的是「整块网格共享一束指针光」——指针落在任意一张卡上，
 *      邻卡的边缘会一起亮起来（`magic-bento.tsx` 顶部有说明）。这是普通 `:hover`
 *      做不出来的整体感，也是四张卡「像一组」而不是「四个盒子」的原因。
 *    · 图版换成图表（`LandingFeatureCharts.tsx`），每张图把标题那句话画成数据。
 *
 * v3.1（2026-10-13）标题改由 **GSAP `SplitText` 逐字滚动揭示**（滚到哪亮到哪），
 *    替代原来的 `PageEntrance` 整体淡入 —— 整页接入滚动层后，标题也该跟着滚动走，
 *    而不是「进入视口就一次性播完」。
 *
 * v3.2（2026-10-13）**图表动起来**（原来四张图是静图，滚过去很单调）：
 *    · 每张图一套**入场**：进视口播一次 —— 线被画出来 / 柱从基线长起来 /
 *      圆环从 0 扫满 / 数字滚上去（`LandingFeatureCharts.tsx` 内各写各的，
 *      播放时机由 `landing-chart-motion.ts` 统一管）。
 *    · 每张图一套**常驻循环**：光点呼吸、虚线流动、高光扫过、环上断线绕行。
 *      ⚠️ 循环必须「离视口即暂停」，否则滚走了还在跑，白烧 CPU。
 *    · 整块网格加一层**滚动视差**（`y: 16 → -16`，`scrub: 1`）：
 *      网格和标题之间有了前后关系，这一屏才不像一张平贴的图版。
 *      ⚠️ 视差挂在**网格容器**上，不能挂到 `.magic-bento__cell` ——
 *      那一层的 `transform` 已被 bento 自己的入场占用（会互相覆盖）。
 *
 * 纪律：仍**只用一个点缀色**（图表主色统一 `--severity-low-ink`）。
 * 唯一用到多色的是「量表分层」——那是**语义色阶**（低/中/高），不是装饰色。
 *
 * ⚠️ 列数与跨列必须**成对**改：`columns=3` 配 `colSpan 2/1/1/2` 才刚好铺满两行
 *    （2+1 与 1+2）。改动任一项都会在网格里留下空洞。
 */
export function LandingFeatures() {
  const rootRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const { prefersReducedMotion } = useMotionPreferences();

  /**
   * 标题逐字揭示。
   *
   * ⚠️ `SplitText` **会真的改写 DOM**（把每个字包进一个 `span`），React 并不知情，
   * 所以必须在 cleanup 里 `revert()` 还原，否则 React 后续 diff 会对着被拆过的
   * DOM 做协调，直接错位。
   *
   * ⚠️ 位移只用**像素**（`y: 10`）不用百分比：中文字形是方块、没有下伸部，
   * 用 `yPercent` 在换行时会让第二行的字被顶出容器（要么被裁、要么盖住下一段）。
   *
   * ⚠️ `ease` 用 `linear`：这是**跟着滚动位置走**的揭示，用缓动会和手指脱节。
   * 逐字错落（`stagger`）负责「流畅」，缓动曲线负责「同步」，两者不要混。
   *
   * reduced-motion 下整段不执行 —— 因为初始状态来自 `fromTo` 而不是 CSS，
   * 不执行就等于标题原样可见，不会留下一排半透明的字。
   */
  useGSAP(
    () => {
      const root = rootRef.current;
      const title = titleRef.current;
      if (prefersReducedMotion || !root || !title) return;

      const split = new SplitText(title, { type: 'chars', charsClass: 'landing-feature-char' });
      const tween = gsap.fromTo(
        split.chars,
        { opacity: 0.12, y: 10 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.05,
          ease: SCROLL_EASE.linear,
          scrollTrigger: {
            trigger: root,
            start: 'top 78%',
            end: 'top 42%',
            scrub: 1,
          },
        },
      );

      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
        split.revert();
      };
    },
    { scope: rootRef, dependencies: [prefersReducedMotion], revertOnUpdate: true },
  );

  /**
   * 网格视差。
   *
   * ⚠️ 幅度只有 ±16px：大一点的视差在「网格行高 320px、卡与卡只隔 16px」的版面里
   *    会被读成「卡片在飘」，而不是「有前后关系」。
   * ⚠️ `ease` 必须 `linear`：这是**跟着滚动位置**的量，用缓动会和手指脱节。
   * ⚠️ 起止对称（`+16 → -16`）：段落滚到视口正中时 y 正好是 0，
   *    也就是「用户真正在看这一屏时它是正位的」，偏移只发生在进出场的边缘。
   */
  useGSAP(
    () => {
      const grid = gridRef.current;
      if (prefersReducedMotion || !grid) return;

      const tween = gsap.fromTo(
        grid,
        { y: 16 },
        {
          y: -16,
          ease: SCROLL_EASE.linear,
          scrollTrigger: { trigger: rootRef.current, start: 'top bottom', end: 'bottom top', scrub: 1 },
        },
      );

      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    },
    { scope: rootRef, dependencies: [prefersReducedMotion], revertOnUpdate: true },
  );

  return (
    <section
      ref={rootRef}
      className="relative w-full px-6 pb-24 sm:px-10 sm:pb-32"
      aria-labelledby="landing-features-title"
    >
      <div className="mx-auto w-full max-w-6xl">
        <h2
          ref={titleRef}
          id="landing-features-title"
          className="max-w-[20em] text-token-display-metric font-content font-normal leading-[1.35] text-[color:var(--text-primary)]"
        >
          不是又一个聊天框
        </h2>

        <div className="mt-14" ref={gridRef}>
          <MagicBento
            columns={3}
            rowHeight={320}
            items={[
              {
                id: 'memory',
                colSpan: 2,
                visual: <MemoryChart />,
                title: '对话记得你说过的话',
                description:
                  '它不会每开一次新对话就把你忘干净。你提过的压力源、睡眠状况、在意的人，会留在上下文里，下一次接着聊。',
              },
              {
                id: 'vault',
                visual: <PrivacyGauge />,
                title: '数据只留在你这里',
                description: '记录不做公开排名，统计口径仅用于支持你本人。',
              },
              {
                id: 'scales',
                visual: <ScaleBars />,
                title: '12 个专业量表',
                description: 'PHQ-9、GAD-7、PSS-10、ISI 等常用筛查工具，附风险分层。',
              },
              {
                id: 'trend',
                colSpan: 2,
                visual: <TrendChart />,
                title: '测评、打卡、趋势，本来就是一件事',
                description: '单次测评只说明当下，长期记录才看得出走向。三者汇进同一条趋势线，你不需要自己拼。',
              },
            ]}
          />
        </div>
      </div>
    </section>
  );
}

export default LandingFeatures;

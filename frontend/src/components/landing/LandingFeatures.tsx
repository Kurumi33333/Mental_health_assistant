import { useMemo, useRef } from 'react';
import { landingAudio } from '@/lib/landing-audio';

import { MagicBento } from '@/components/ui/magic-bento';
import { ShuffleText } from '@/components/ui/shuffle-text';
import { gsap, ScrollTrigger, SCROLL_EASE, SCRUB, SplitText, useGSAP } from '@/lib/landing-scroll';
import { cn } from '@/lib/utils';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import './landing-extras.css';

import { ChartAxisContext, createChartAxisRegistry } from './landing-chart-axis';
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
 * v3.2（2026-10-13）**图表动起来**：每张图一套入场 + 一套常驻循环，
 *    整块网格加一层滚动视差。
 *
 * v3.3（2026-10-14）**整段 pin 住，四张图依次长出来** —— 对齐 page2 的机制。
 *    v3.2 的问题是四张图各管各的 `ScrollTrigger`，而这一屏**永远不会滚出视口**
 *    （整屏一屏），所以「进视口播一次」在滚过这一屏时**四张图会同时播完**，
 *    读起来像「图版闪了一下」，没有 page2 那种「滚到哪、长到哪」的吸附感。
 *    现在整段 `pin` 住约 2.4 屏，四张图的入场挂在**同一条 scrub 轴**上：
 *      · MemoryChart  `0.0 → 0.6` 屏
 *      · PrivacyGauge `0.6 → 1.2`
 *      · ScaleBars    `1.2 → 1.8`
 *      · TrendChart   `1.8 → 2.304`（末张留 0.096 屏余量，让「四张都长好了」有一拍停留）
 *    往回滚一起倒放，和 page2 完全同一套手感。
 *
 * ⚠️ 这条轴**刻意不写 `invalidateOnRefresh`** —— 环图的数字要带 `%` 后缀，
 *    只能用代理对象 + `onUpdate` 写 `textContent`，而那句会让 refresh 时动画归零渲染一次，
 *    代理对象不是 DOM 元素、不归渲染管线管，归零后就永久停在 0（详见 `landing-chart-motion.ts`）。
 *    别「顺手补上」它。
 *
 * 纪律：仍**只用一个点缀色**（图表主色统一 `--severity-low-ink`）。
 * 唯一用到多色的是「量表分层」——那是**语义色阶**（低/中/高），不是装饰色。
 *
 * ⚠️ 列数与跨列必须**成对**改：`columns=3` 配 `colSpan 2/1/1/2` 才刚好铺满两行
 *    （2+1 与 1+2）。改动任一项都会在网格里留下空洞。
 *
 * ⚠️ 本组件的**任何祖先都不能有 `overflow: hidden`**：`pin` 会把它变成
 *    `position: fixed`，祖先的裁剪会把它切掉（落地页 Hero 根节点就带 `overflow-hidden`，
 *    所以本段必须挂在 Hero 的**兄弟位**）。
 */

/**
 * 四张图在段落轴上的排期（1 单位 = 1 屏滚动）。
 *
 * 依次入场、**不重叠** —— 用户要的就是「滚到哪张图，哪张图才长出来」。
 * 最后一张留 0.08 屏余量，让「四张图都长好了」有一拍停留再放开 pin。
 *
 * ⚠️ 这是**版面排期**，不是响应式状态：只在挂载时被图表读一次（父组件建轴取的是快照）。
 */
const CHART_SCROLL_SCALE = 1.2;

const CHART_AXIS = {
  memory: { at: 0, span: 0.5 * CHART_SCROLL_SCALE },
  vault: { at: 0.5 * CHART_SCROLL_SCALE, span: 0.5 * CHART_SCROLL_SCALE },
  scales: { at: 1.0 * CHART_SCROLL_SCALE, span: 0.5 * CHART_SCROLL_SCALE },
  trend: { at: 1.5 * CHART_SCROLL_SCALE, span: 0.42 * CHART_SCROLL_SCALE },
} as const;


/**
 * 网格行高（CSS 长度，交给 `MagicBento` 塞进 `minmax()`）。
 *
 * ── 为什么必须随视口收缩（2026-10-14）────────────────────────────────────
 * 本段被 `pin` 成**一屏高的舞台**。舞台高度 = `max(100dvh, 内容高)`，
 * 而 pin 之后它是 `position: fixed` —— 视口比内容矮时，多出来的那截**掉到视口外且滚不到**。
 *
 * 实测（1440 宽）：内容高 = 标题 56 + `mt-14` 56 + 两行 640 + 缝 12 = **764px**。
 * 所以视口矮于 764px 就会切底。预算反推：
 *   内容高 = 124 + 2 × 行高 ≤ 视口高   →   行高 ≤ 50dvh − 62
 * 每档再减 12px（两行合计 24px）呼吸 → `50dvh − 74`。
 * 上限 320 是桌面基准（1440×900 下算出 376，被钳到 320，
 * **所以桌面视口的版面与改动前完全一致**，验收基线不受影响）；下限 200 防止极矮视口压成纸片。
 */
const GRID_ROW_HEIGHT = '300px';

export function LandingFeatures() {
  const rootRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
    const { prefersReducedMotion } = useMotionPreferences();
  const animated = !prefersReducedMotion;

  // ⚠️ 必须 `useMemo`：登记表要在**渲染期**就存在 —— 四张图渲染时就得拿到同一个对象，
  //    而它们的渲染发生在父组件的 effect 之前（详见 `landing-chart-axis.ts` 顶部说明）。
  const registry = useMemo(() => createChartAxisRegistry(), []);

  /**
   * 滚动编排：标题逐字揭示 → 网格视差落位 → 整段 pin 住，四张图依次入场。
   *
   * ⚠️ 三件事写在**同一个 `useGSAP`** 里不是图省事：它们共用 `root` 的几何。
   *    特别是标题/视差两条 `ScrollTrigger` 必须在 **pin 那条之前**建，
   *    否则 `refresh()` 恰好在 pin 中途发生时，量到的 `root` rect 是 `position: fixed`
   *    的冻结值（ScrollTrigger 会在 refresh 时先撤销 pin 再量，但把顺序写死更稳）。
   *
   * ⚠️ `SplitText` **会真的改写 DOM**（把每个字包进 `span`），React 并不知情，
   *    所以必须在 cleanup 里 `revert()` 还原，否则 React 后续 diff 会对着被拆过的
   *    DOM 做协调，直接错位。
   *
   * ⚠️ 标题位移只用**像素**（`y: 10`）不用百分比：中文字形是方块、没有下伸部，
   *    用 `yPercent` 在换行时会让第二行的字被顶出容器（要么被裁、要么盖住下一段）。
   *
   * ⚠️ 揭示/视差的 `ease` 用 `linear`：这是**跟着滚动位置走**的连续量，用缓动会和手指脱节。
   *    逐字错落（`stagger`）负责「流畅」，缓动曲线负责「同步」，两者不要混。
   *
   * reduced-motion 下整段不执行 —— 初始状态来自 `from`/`fromTo` 而不是 CSS，
   * 不执行就等于标题和图表原样可见，不会留下一排半透明的字 / 半张画好的图。
   */
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!animated || !root) return;

      const splits: SplitText[] = [];
      const tweens: gsap.core.Tween[] = [];

      // ── ① 标题逐字揭示（在 pin 开始之前播完）─────────────────────────
      // `end: 'top 42%'` 落在 `start: 'top top'`（pin 起点）之前，
      // 所以「吸附住的那一刻标题已经全亮」，不会和四张图的入场抢注意力。
      const title = titleRef.current;
      if (title) {
        const split = new SplitText(title, { type: 'chars', charsClass: 'landing-feature-char' });
        splits.push(split);
        tweens.push(
          gsap.fromTo(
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
                // 逐字揭示是「与滚动严格同步」的量（`ease: linear`），所以用 `sync` 档：
                // 叠 1 秒的追赶会让「滚到哪亮到哪」变成「滚过去了才慢慢亮完」。
                scrub: SCRUB.sync,
              },
            },
          ),
        );
      }

      // ── ② 网格视差落位 ────────────────────────────────────────────────
      // ⚠️ 幅度只有 24px：大一点的视差在「网格行高 320px、卡与卡只隔 16px」的版面里
      //    会被读成「卡片在飘」，而不是「有前后关系」。
      // ⚠️ 终点是 `'top top'`（= pin 起点）：段落升满一屏时网格**正好归位**，
      //    于是 pin 住的整段里网格是静止的 —— 让位给四张图的生长，不互相打架。
      const grid = gridRef.current;
      if (grid) {
        tweens.push(
          gsap.fromTo(
            grid,
            { y: 24 },
            {
              y: 0,
              ease: SCROLL_EASE.linear,
              scrollTrigger: { trigger: root, start: 'top bottom', end: 'top top', scrub: SCRUB.sync },
            },
          ),
        );
      }

      // ── ③ 四张图依次长出来（按时间播放，不 pin、不 scrub）─────────────
      // 2026-10-20：原来整段 pin 住 + scrub，滚到这里会「被抓住」，用户反馈僵硬。
      // 现在网格在正常文档流里，滚到约 72% 时四张图按 0.42s 间隔依次长出，播完即止。
      // 每张图仍由登记表的「把手」驱动（只收一个 0→1 的进度），图本身不知道时间从哪来。
      const axis = gsap.timeline({ paused: true });
      const handles = [...registry.list()].sort((x, y) => x.at - y.at);
      handles.forEach((handle, i) => {
        const proxy = { q: 0 };
        axis.fromTo(
          proxy,
          { q: 0 },
          {
            q: 1,
            duration: 1.3,
            ease: 'power1.out',
            immediateRender: false,
            onStart: () => {
              landingAudio.bell(8 + i * 2, 0.1);
              landingAudio.bubble(i);
            },
            onUpdate: () => {
              handle.last = proxy.q;
              handle.apply(proxy.q);
            },
          },
          i * 0.42,
        );
      });

      const gate = ScrollTrigger.create({
        trigger: grid ?? root,
        start: 'top 72%',
        onEnter: () => axis.play(),
        onLeaveBack: () => axis.reverse(),
      });
      // 常驻循环只在这一段靠近视口时运行
      const liveTrigger = ScrollTrigger.create({
        trigger: root,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => registry.setLive(self.isActive),
      });
      registry.setLive(liveTrigger.isActive);

      return () => {
        tweens.forEach((tween) => {
          tween.scrollTrigger?.kill();
          tween.kill();
        });
        splits.forEach((split) => split.revert());
        gate.kill();
        liveTrigger.kill();
        axis.kill();
      };
    },
    { scope: rootRef, dependencies: [animated], revertOnUpdate: true },
  );

  return (
    <section
      ref={rootRef}
      className={cn(
        'relative w-full px-6 sm:px-10',
        'py-24 sm:py-32',
      )}
      aria-labelledby="landing-features-title"
    >
      <ChartAxisContext.Provider value={registry}>
        <div className="features-inner mx-auto w-full max-w-6xl">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
            <div>
              <ShuffleText
                text="BEYOND CHAT · 不止是聊天"
                charset="ABCDEFGHIJKLMNOPQRSTUVWXYZ"
                className="text-token-meta font-medium tracking-[0.3em] text-[color:var(--severity-low-ink)]"
                onScramble={() => landingAudio.scramble()}
              />
              <h2
                ref={titleRef}
                id="landing-features-title"
                className="mt-4 max-w-[20em] text-token-display-hero font-content font-normal leading-[1.25] text-[color:var(--text-primary)]"
              >
                不是又一个聊天框
              </h2>
            </div>
            <p className="text-token-body max-w-[22em] leading-[1.9] text-[color:var(--text-secondary)] lg:pb-2">
              记得住、看得见、护得好 —— 四件事，让一次次倾诉真的沉淀成对自己的了解。
            </p>
          </div>

          <div className="features-bento mt-8" ref={gridRef}>
            <MagicBento
              columns={3}
              rowHeight={GRID_ROW_HEIGHT}
              items={[
                {
                  id: 'memory',
                  colSpan: 2,
                  visual: <MemoryChart axisAt={CHART_AXIS.memory.at} axisSpan={CHART_AXIS.memory.span} />,
                  title: '对话记得你说过的话',
                  description:
                    '它不会每开一次新对话就把你忘干净。你提过的压力源、睡眠状况、在意的人，会留在上下文里，下一次接着聊。',
                },
                {
                  id: 'vault',
                  visual: <PrivacyGauge axisAt={CHART_AXIS.vault.at} axisSpan={CHART_AXIS.vault.span} />,
                  title: '数据只留在你这里',
                  description: '记录不做公开排名，统计口径仅用于支持你本人。',
                },
                {
                  id: 'scales',
                  visual: <ScaleBars axisAt={CHART_AXIS.scales.at} axisSpan={CHART_AXIS.scales.span} />,
                  title: '12 个专业量表',
                  description: 'PHQ-9、GAD-7、PSS-10、ISI 等常用筛查工具，附风险分层。',
                },
                {
                  id: 'trend',
                  colSpan: 2,
                  visual: <TrendChart axisAt={CHART_AXIS.trend.at} axisSpan={CHART_AXIS.trend.span} />,
                  title: '测评、打卡、趋势，本来就是一件事',
                  description: '单次测评只说明当下，长期记录才看得出走向。三者汇进同一条趋势线，你不需要自己拼。',
                },
              ]}
            />
          </div>
        </div>
      </ChartAxisContext.Provider>
    </section>
  );
}

export default LandingFeatures;

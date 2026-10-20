import { useMemo, useRef } from 'react';
import { landingAudio } from '@/lib/landing-audio';

import { MagicBento } from '@/components/ui/magic-bento';
import { ShuffleText } from '@/components/ui/shuffle-text';
import { addPinCushion, gsap, SCROLL_EASE, SCRUB, SplitText, useGSAP } from '@/lib/landing-scroll';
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

/** 段落轴总长（屏）。约 2.4 屏 —— 在原有节奏上增加 20% 展示距离。 */
const TOTAL_SPAN = 2 * CHART_SCROLL_SCALE;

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
const GRID_ROW_HEIGHT = 'clamp(190px, 50dvh - 96px, 320px)';

export function LandingFeatures() {
  const rootRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const activeChartRef = useRef(-1);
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

      // ── ③ 段落轴：pin 住 + 四张图依次长出来 ───────────────────────────
      // 1 单位 = 1 屏滚动（`end` 用函数形式，视口变化时 refresh 会重算）。
      const axis = gsap.timeline({
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: () => `+=${window.innerHeight * TOTAL_SPAN}`,
          pin: true,
          // scrub 给 1s 的追赶时间：滚动停下的瞬间动画还会「滑」一小段才落定，
          // 这正是「流畅」的来源；给 0 会与手指严格同步，反而显得生硬。
          scrub: SCRUB.pinned,
          anticipatePin: 0,
          onToggle: (self) => registry.setLive(self.isActive),
          // 滚到哪张图，就给哪张图一个「亮」音：四张图四个音高，随进度爬升
          onUpdate: (self) => {
            const scaled = self.progress * TOTAL_SPAN;
            const idx = [CHART_AXIS.memory, CHART_AXIS.vault, CHART_AXIS.scales, CHART_AXIS.trend].reduce(
              (n, c, i) => (scaled >= c.at + 0.02 ? i : n),
              -1,
            );
            if (idx !== activeChartRef.current) {
              if (idx > activeChartRef.current) {
                landingAudio.bell(8 + idx * 2, 0.1);
                landingAudio.bubble(idx);
              }
              activeChartRef.current = idx;
            }
          },
        },
      });

      // ⚠️ **先把总长显式钉成 TOTAL_SPAN**，再往里排东西 —— 别省这一步。
      //    GSAP 时间轴的总长 = 最后一个 tween 的结束点，所以「谁最后结束」一变，
      //    其它图的**相对位置就跟着漂**（page2 的气泡就栽在这上面，见 §AB.7）。
      //    钉成 TOTAL_SPAN 之后，下面每个 `at` 就直接等于「第几屏」。
      //    （用「一个空对象 + 只给 duration」当占位 —— GSAP 官方给时间轴补空白时长的写法。）
      axis.to({}, { duration: TOTAL_SPAN, ease: 'none' }, 0);

      // 每张图一条**代理 tween**：把 `q`（该图的入场进度 0→1）推给把手。
      // 代理对象是本文件私有的 `{ q }`，图的把手只收到一个 0→1 的数 —— 图不知道
      // 自己在段落轴上的位置，也不知道别人存在，耦合只有这一个数字。
      registry.list().forEach((handle) => {
        const proxy = { q: 0 };
        axis.fromTo(
          proxy,
          { q: 0 },
          {
            q: 1,
            duration: handle.span,
            ease: 'none',
            // ⚠️ 必须 `immediateRender: false`：默认 `fromTo` 会**立刻**把起点写进代理，
            //    于是轴一建好四张图就都被推到各自的 `q=0`（无害），
            //    但更麻烦的是它会在建轴时就把后面的图「预热」一遍 ——
            //    这里不需要，交给滚动去驱动。
            immediateRender: false,
            onUpdate: () => {
              // `last` 是「重建后补位」用的：图会在父组件建轴**之后**重建一次
              // （尺寸是异步测到的），那时轴不会重播，图靠这个值自己追上。
              handle.last = proxy.q;
              handle.apply(proxy.q);
            },
          },
          handle.at,
        );
      });

      // 建轴时页面可能已经滚进 pin 区间（刷新停在半路），
      // 补一次广播，别让常驻循环等到下一次 onToggle 才醒。
      const pin = axis.scrollTrigger;
      const innerEl = root.querySelector('.features-inner');
      if (innerEl) addPinCushion(root, innerEl, pin);
      if (pin) registry.setLive(pin.isActive);

      return () => {
        tweens.forEach((tween) => {
          tween.scrollTrigger?.kill();
          tween.kill();
        });
        splits.forEach((split) => split.revert());
        // `axis` 的 ScrollTrigger 由 `useGSAP` 的 context 回收（和 page2 那条主线一样），
        // 这里不再手动 kill —— 手动 kill 反而会在 context 里留下悬空引用。
      };
    },
    { scope: rootRef, dependencies: [animated], revertOnUpdate: true },
  );

  return (
    <section
      ref={rootRef}
      className={cn(
        'relative w-full px-6 sm:px-10',
        // 动效版：整段变成**一屏高的舞台**，内容垂直居中 —— pin 住之后
        // 「舞台」的观感和 page2 的 `.process-stage--animated` 一致。
        // ⚠️ 舞台高度会被钉成 `max(100dvh, 内容高)`，所以内容必须矮于视口 ——
        //    行高由 `GRID_ROW_HEIGHT` 随视口收缩来保证（见该常量的注释）。
        // 静态版（reduced-motion）退回原来的流式版式，用 padding 撑开。
        animated ? 'flex min-h-[100dvh] flex-col justify-center' : 'pb-24 sm:pb-32',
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

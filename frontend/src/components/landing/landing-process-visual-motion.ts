import { gsap } from '@/lib/landing-scroll';

/**
 * 落地页 · 「三步」右侧视觉示意的**入场驱动**（2026-10-13）。
 *
 * ── 为什么单独一个文件（改前必读）──────────────────────────────────────────
 * `react-refresh/only-export-components` 不允许一个文件同时导出组件和普通函数
 * （组件文件必须是「只导出组件」才能保住 Fast Refresh）。所以这里只放**行为**，
 * 渲染在 `LandingProcessVisuals.tsx`。同类先例：`landing-chart-motion.ts`。
 *
 * ── 与 `landing-chart-motion.ts` 的区别（别混）────────────────────────────
 * · `useChartMotion` 是**自给自足**的：它自己建 ScrollTrigger，进视口播一次。
 *   适合特性卡那四张图 —— 它们在正常文档流里，会真的滚进滚出视口。
 * · `enterProcessVisual` 是**被动**的：它不建任何 ScrollTrigger，只往调用方给的
 *   时间轴上塞 tween。因为「三步」这一段是 `pin` 住的，整段**不会**滚出视口，
 *   「进视口播一次」这套在这里根本不成立；能用的只有「滚动进度 = 播放进度」。
 *
 * ── 分组的写法 ─────────────────────────────────────────────────────────────
 * 用 `data-vis` **属性**标记「这块要动、怎么动」，不用类名：
 * 类名是给样式用的，属性是给行为用的。混在一起的话，改一次样式就会静默改掉动画。
 *
 * | `data-vis` | 动什么 | 怎么动 |
 * |---|---|---|
 * | `fade`  | 网格线 / 角标水印 | 淡入（先铺「坐标系」） |
 * | `rise`  | 面积 | 从基线 `scaleY: 0 → 1` 立起来 |
 * | `grow`  | 长条 | 从左边 `scaleX: 0 → 1` 长出去 |
 * | `draw`  | 折线 | 描边画出来（`stroke-dashoffset`） |
 * | `pop`   | 气泡 / 圆点 / 徽标 / 数字 | `back.out` 弹出（带一次回弹） |
 * | `count` | 数字 | 从 0 滚上去（`data-count-to` / `data-count-decimals`；**不支持后缀**，见下） |
 *
 * ⚠️ 一个元素可以同时属于多组，用空格分隔：`data-vis="count pop"` =
 *    「一边滚数字、一边弹出来」。所以选择器用的是 `~=`（按词匹配）而不是 `=`。
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

/** 一次「弹出」的错落间隔（时间轴单位 = 1 屏滚动）。 */
const POP_STAGGER = 0.075;

/**
 * 把 `root` 里所有标了 `data-vis` 的元素按分组挂到 `timeline` 的 `at` 位置。
 *
 * 返回清理函数：数字滚动是直接写 `textContent` 的副作用，**不在 GSAP 的 revert
 * 范围内**（revert 只还原它自己动过的属性值），必须自己把原值写回去。
 * 不还原的话，切到 reduced-motion 重建时会停在半路的 4。
 *
 * @param at 时间轴上的起点（1 单位 = 1 屏滚动）。
 */
export function enterProcessVisual(
  timeline: gsap.core.Timeline,
  root: HTMLElement | null,
  at: number,
): () => void {
  if (!root) return () => {};

  const cleanups: Array<() => void> = [];
  // ⚠️ `~=`（按词匹配）而不是 `=`：一个元素可以同时属于多组（`data-vis="count pop"`）。
  const query = (name: string) => gsap.utils.toArray<Element>(`[data-vis~="${name}"]`, root);

  // ① 铺底：网格线 / 角标水印 —— 先把「坐标系」放好，后面的东西才有地方落。
  const fades = query('fade');
  if (fades.length) {
    timeline.fromTo(
      fades,
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: 0.42, ease: 'power2.out', stagger: 0.06 },
      at,
    );
  }

  // ② 面积：从基线立起来。
  const rises = query('rise');
  if (rises.length) {
    timeline.fromTo(
      rises,
      { autoAlpha: 0, scaleY: 0, transformOrigin: '50% 100%' },
      { autoAlpha: 1, scaleY: 1, duration: 0.52, ease: 'power2.out' },
      at + 0.12,
    );
  }

  // ③ 长条：从左边长出去。
  const grows = query('grow');
  if (grows.length) {
    timeline.fromTo(
      grows,
      { scaleX: 0, transformOrigin: '0% 50%' },
      { scaleX: 1, duration: 0.55, ease: 'power3.out' },
      at + 0.1,
    );
  }

  // ④ 折线：描边画出来。
  query('draw').forEach((element, index) => {
    const geometry = element as SVGGeometryElement;
    // `<polyline>` / `<path>` 才有长度；量到 0 说明还没排版，跳过别建空轴。
    if (typeof geometry.getTotalLength !== 'function') return;
    const length = geometry.getTotalLength();
    if (!length) return;
    timeline.fromTo(
      element,
      { strokeDasharray: `${length}px`, strokeDashoffset: `${length}px` },
      { strokeDashoffset: '0px', duration: 0.62, ease: 'power2.inOut' },
      at + 0.16 + index * 0.06,
    );
  });

  // ⑤ 弹出：气泡 / 圆点 / 徽标 —— `back.out` 就是「message 的那种弹」（一次回弹，不是过冲震荡）。
  query('pop').forEach((element, index) => {
    const isSvg = element.namespaceURI === SVG_NS;
    // ⚠️ SVG 元素的 `transform-origin` 百分比是按**整个 viewBox** 解析的
    //    （`transform-box: view-box`），直接读计算值会让圆点绕着画布中心放大。
    //    GSAP 对 SVG 的 `transformOrigin` 是按**元素自身包围盒**解析的，所以显式给。
    // ⚠️ HTML 元素反过来：读计算值，把 Tailwind 的 `origin-bottom-right` 这类类名
    //    原样转交给 GSAP —— 不指望它自己去读 CSS（GSAP 会缓存 transform）。
    const origin = isSvg
      ? '50% 50%'
      : window.getComputedStyle(element).transformOrigin || '50% 100%';
    // SVG 的 `y` 是用户单位，10 在 240×100 的坐标系里是一大段；缩到 6。
    const drop = isSvg ? 6 : 10;

    timeline.fromTo(
      element,
      { autoAlpha: 0, scale: 0.72, y: drop },
      { autoAlpha: 1, scale: 1, y: 0, transformOrigin: origin, duration: 0.34, ease: 'back.out(2.4)' },
      at + 0.06 + index * POP_STAGGER,
    );
  });

  // ⑥ 数字滚动。
  //
  // ⚠️ 用 GSAP 原生的 `textContent` + `snap`，**不要**用「代理对象 + `onUpdate` 写 DOM」。
  //    踩过的坑（2026-10-13，实测）：代理对象**不是 DOM 元素**，不归 GSAP 的渲染管线管。
  //    `invalidateOnRefresh: true` 会让 `ScrollTrigger.refresh()` 触发 `invalidate()`，
  //    过程中动画被归零渲染一次 —— 代理对象被写到 0 之后就**再也不回填**，
  //    表现为「滚到目标位、读数先对了一下，随即永久停在 0」。
  //    原生 `textContent` 和 `opacity` / `scale` 走同一套渲染与还原逻辑，没有这个问题。
  //
  // ⚠️ 代价：不支持「数字 + 后缀」（`6` 变 `6%` 这种）。真要后缀，得把后缀做成
  //    同级的独立 `<span>`，而不是塞进同一个 textContent。
  query('count').forEach((element, index) => {
    const host = element as HTMLElement;
    const to = Number(host.dataset.countTo ?? '0');
    const decimals = Number(host.dataset.countDecimals ?? '0');
    // 兜底还原：`fromTo` 的 `immediateRender` 会把文本写成 0，而 GSAP 的 `revert()`
    // 对 `textContent` 这种非 CSS 属性是否还原没有保证 —— 自己存一份更稳。
    // （捕获必须在 `fromTo` **之前**，否则存下来的就是被写坏的 0。）
    const original = element.textContent ?? '';
    cleanups.push(() => {
      element.textContent = original;
    });

    timeline.fromTo(
      element,
      { textContent: 0 },
      {
        textContent: to,
        snap: { textContent: decimals > 0 ? 0.1 : 1 },
        duration: 0.55,
        ease: 'power2.out',
      },
      at + 0.04 + index * 0.05,
    );
  });

  return () => {
    cleanups.forEach((fn) => fn());
  };
}

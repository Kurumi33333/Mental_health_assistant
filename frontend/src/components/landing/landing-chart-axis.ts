import { createContext, useContext, useLayoutEffect, useMemo } from 'react';

/**
 * 落地页 · 特性区「四张图共用一条 scrub 轴」的登记表（2026-10-14）。
 *
 * ── 为什么需要它（改前必读）────────────────────────────────────────────────
 * 四张图的入场要挂到**段落 pin 住的那条轴**上，而那条轴由 `LandingFeatures` 创建。
 * 直觉写法是「父建好轴 → 通过 context 传给子」，但这里行不通：
 *
 *   React 的 layout effect 是**子先父后**。四张图的 `useGSAP` 跑的时候，
 *   父组件还没建轴 —— 子组件拿到的一定是 `null`。
 *
 * 所以只能反过来：**子登记、父消费**。
 *   ① 子组件在 layout effect 里把自己的「把手」登记进来（早）
 *   ② 父组件建好轴后取一次快照，逐一把把手挂上去（晚）
 *
 * ⚠️ 登记表必须**在渲染期**就存在（父组件用 `useMemo` 建），因为四张图的
 *    渲染发生在父组件的 effect 之前 —— 它们渲染时就得拿到同一个对象。
 *
 * ⚠️ 登记必须放在 **`useLayoutEffect`** 而不是 `useEffect`：后者是 passive effect，
 *    要等所有 layout effect 跑完才执行，那就比父组件建轴还晚了。
 *
 * ⚠️ 把手必须是**稳定引用**（子组件用 `useMemo` 只建一次）：父组件那条代理 tween
 *    会长期持有它。图内部重建（`ready` 翻转）时只换 `apply` 的闭包，不换把手 ——
 *    这也是「为什么不让父组件直接把图的时间轴 add 进来」的原因：那张时间轴会换。
 */

/** 一张图交给父组件驱动的把手。 */
export interface ChartAxisHandle {
  /** 在段落轴上的起点（1 单位 = 1 屏滚动）。 */
  at: number;
  /** 入场占用的轴长度。 */
  span: number;
  /**
   * 父组件最近一次推过来的进度。
   * ⚠️ 图会在父组件建轴**之后**重建一次（`useElementSize` 的尺寸是异步测到的），
   *    而轴上的代理 tween 不会因此重播 —— 重建后要用这个值**立刻补位**，
   *    否则图会停在 progress 0，直到用户再滚一下才跟上。
   */
  last: number;
  /** 段落当前是否钉住（常驻循环的启停门）。同样用于重建后补位。 */
  live: boolean;
  /** 把本图的入场推到 `p`（0→1）。图重建后会指向**新的**那条时间轴。 */
  apply: (p: number) => void;
  /** 段落「钉住 / 已离开」的通知口。 */
  setLive: (live: boolean) => void;
}

export interface ChartAxisRegistry {
  add: (handle: ChartAxisHandle) => void;
  remove: (handle: ChartAxisHandle) => void;
  /** 父组件建轴时取一次快照（之后新增的把手不会自动补挂）。 */
  list: () => ChartAxisHandle[];
  /**
   * 段落「钉住 / 已离开」的广播口（pin 持有者调）。
   *
   * ⚠️ 做成**方法**而不是 `registry.live = …` 这样的公开字段：后者会被
   *    `react-hooks/immutability` 拦下（登记表是 `useMemo` 的返回值，
   *    在组件里直接改它的字段属于「改 hook 产出物」）。
   *    状态收进闭包，对外只暴露一个动词，也顺手挡住了「组件乱改登记表」。
   */
  setLive: (live: boolean) => void;
}

export const ChartAxisContext = createContext<ChartAxisRegistry | null>(null);

/** 取登记表。不在 `LandingFeatures` 里时为 `null`，此时图表退回「自己管自己」。 */
export function useChartAxisRegistry() {
  return useContext(ChartAxisContext);
}

export function createChartAxisRegistry(): ChartAxisRegistry {
  const handles: ChartAxisHandle[] = [];
  let live = false;

  const registry: ChartAxisRegistry = {
    add: (handle) => {
      if (!handles.includes(handle)) handles.push(handle);
      // ⚠️ 两件事都要做，缺一不可：
      //    · `handle.live = …` 是**记录值** —— 图自己的 layout effect 稍后会读它来「补位」
      //      （`attach.setLive(attach.live)`）。此刻 `handle.setLive` 还是建把手时的空实现
      //      （图的 `useGSAP` 还没跑），只调 `setLive` 的话这个字段会一直停在 false。
      //    · `handle.setLive(…)` 是**立刻生效**的通知 —— 万一登记发生在「已经钉住」之后，
      //      把手也能马上知道自己该是活的（不然要等下一次 onToggle 才醒）。
      handle.live = live;
      handle.setLive(live);
    },
    remove: (handle) => {
      const index = handles.indexOf(handle);
      if (index >= 0) handles.splice(index, 1);
    },
    list: () => handles.slice(),
    setLive: (next) => {
      live = next;
      handles.forEach((handle) => handle.setLive(next));
    },
  };
  return registry;
}

/**
 * 图表侧的一行接入：建一个**稳定**把手，并在 layout effect 里登记。
 *
 * 四张图各自写一遍「建把手 + 登记」也行，但那段样板里有两个极易写错的地方
 * （`useMemo` 漏掉会让把手每渲染一次就换一个；用 `useEffect` 登记会晚于父组件建轴），
 * 所以收进这里只写一次。
 *
 * @param at   在段落轴上的起点（1 单位 = 1 屏滚动）。
 * @param span 入场占用的轴长度。
 * @returns    不在 `ChartAxisContext` 里时返回 `null` —— 图表自动退回独立模式。
 *
 * ⚠️ `at` / `span` 只在**挂载时**被父组件读一次（父组件建轴时取的是快照）。
 *    挂载后再改这两个值不会生效 —— 它们是「版面排期」，不是响应式状态。
 */
export function useChartAxisHandle(at: number, span: number): ChartAxisHandle | null {
  const registry = useChartAxisRegistry();

  // ⚠️ 必须 `useMemo`：父组件那条代理 tween 会长期持有这个对象。
  //    每次渲染都新建的话，父组件拿到的是上一帧的孤儿，`apply` 永远打不到图上。
  const handle = useMemo<ChartAxisHandle | null>(
    () => (registry ? { at, span, last: 0, live: false, apply: () => {}, setLive: () => {} } : null),
    [registry, at, span],
  );

  // ⚠️ 必须 `useLayoutEffect`：`useGSAP` 也是 layout effect，而 layout effect
  //    是「子先父后」—— 登记只要晚一步（比如写成 `useEffect`），
  //    父组件建轴取快照时就看不到这个把手了。
  useLayoutEffect(() => {
    if (!handle || !registry) return;
    registry.add(handle);
    return () => registry.remove(handle);
  }, [handle, registry]);

  return handle;
}

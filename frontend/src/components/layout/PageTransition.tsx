import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FRAMER_MOTION } from '@/lib/motion-config';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

interface PageTransitionProps {
  children: ReactNode;
  routeKey: string;
}

const PAGE_TRANSITION_DEBUG = import.meta.env.DEV;

/**
 * 退场看门狗的宽限期（毫秒）。
 * 正常退场动画时长不超过 maxExitLeadSeconds（见 motion-config），
 * 这里在真实上界之外再留一段余量，避免慢设备上误报。
 */
const EXIT_WATCHDOG_GRACE_MS = 800;

export default function PageTransition({ children, routeKey }: PageTransitionProps) {
  const { prefersReducedMotion, reducedDuration, reducedEase } = useMotionPreferences();

  const routeStates = prefersReducedMotion
    ? {
        initial: FRAMER_MOTION.reducedMotion.route.initial,
        animate: {
          ...FRAMER_MOTION.reducedMotion.route.animate,
          transition: {
            duration: reducedDuration,
            ease: reducedEase,
          },
        },
        exit: {
          ...FRAMER_MOTION.reducedMotion.route.exit,
          transition: {
            duration: reducedDuration,
            ease: reducedEase,
          },
        },
      }
    : {
        initial: FRAMER_MOTION.route.shell.initial,
        animate: {
          ...FRAMER_MOTION.route.shell.animate,
          transition: FRAMER_MOTION.route.shell.transition,
        },
        exit: {
          ...FRAMER_MOTION.route.shell.exit,
          transition: {
            ...FRAMER_MOTION.route.shell.transition,
            duration: Math.min(
              FRAMER_MOTION.route.shell.transition.duration,
              FRAMER_MOTION.route.maxExitLeadSeconds,
            ),
          },
        },
      };

  // ── 开发期退场看门狗（仅 DEV 生效，不改变任何生产行为）──────────────────
  // 背景：AnimatePresence 的退场动画若永不完成，旧路由子树会永久卡在
  // `opacity: 0; position: absolute` 而不卸载；再切回同一路由时 React 按 key
  // 复用这个卡死的节点，入场动画不再触发 → 整页永久空白。
  // 已知成因：子树内存在重复的 layoutId（同一个 id 同时渲染了两份），
  // 见 components/ui/gooey-input.tsx 的说明。
  //
  // 这个故障最要命的地方不是"白屏"，而是"一声不响"——没有任何报错，症状离
  // 成因极远。这里只在开发期把静默故障变成一条明确告警。
  // 刻意不做"超时强制放行"：那会掩盖真正的 bug，且过渡中重挂容器必然闪屏。
  const previousRouteKeyRef = useRef(routeKey);
  const exitWatchdogRef = useRef<number | null>(null);

  const clearExitWatchdog = useCallback(() => {
    if (exitWatchdogRef.current !== null) {
      window.clearTimeout(exitWatchdogRef.current);
      exitWatchdogRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!PAGE_TRANSITION_DEBUG) return;

    const isRouteChange = previousRouteKeyRef.current !== routeKey;
    previousRouteKeyRef.current = routeKey;
    if (!isRouteChange) return;

    clearExitWatchdog();
    // 两种动效分支的退场时长取较大者作为上界，再叠加宽限期。
    const expectedExitMs =
      Math.max(FRAMER_MOTION.route.maxExitLeadSeconds, reducedDuration) * FRAMER_MOTION.time.msPerSecond +
      EXIT_WATCHDOG_GRACE_MS;

    exitWatchdogRef.current = window.setTimeout(() => {
      exitWatchdogRef.current = null;
      console.error(
        `[PageTransition] 路由退场超过 ${Math.round(expectedExitMs)}ms 仍未完成，` +
          '上一路由的子树可能没有卸载，页面会表现为整页空白。\n' +
          '最常见成因：刚离开的路由所渲染的子树里存在重复的 layoutId' +
          '（同一个 layoutId 同时渲染了两份）。请优先排查该路由渲染的组件。',
      );
    }, expectedExitMs);

    return clearExitWatchdog;
  }, [routeKey, reducedDuration, clearExitWatchdog]);

  /*
   * ⚠️ 这里必须是 `overflow-clip` 而不是 `overflow-hidden`。
   *
   * 两者都能裁掉退场页面的溢出，但语义差一个关键点：
   * `overflow: hidden` 会让本元素**变成滚动容器**（scrollport），而本元素自己不滚
   * （它是 `h-full`，祖先无确定高度时 `h-full` 解析为 auto，随内容长高）。
   * 于是它内部任何 `position: sticky` 都以它为准 —— 它不滚，sticky 就**永远不吸顶**，
   * 而且不报错、不报警，只表现为「粘性面板跟着页面滚走了」。
   * 因为本元素是全站所有路由的祖先，这个副作用会**影响每一个页面**。
   *
   * `overflow: clip` 同样裁剪，但**不建立滚动容器**，sticky 因此恢复按视口工作。
   * 兼容性：Chrome 90+ / Safari 16+ / Firefox 81+，本项目目标环境均满足。
   *
   * 改回 `overflow-hidden` 前请先确认没有任何页面用到 sticky。
   */
  return (
    <div className="h-full w-full overflow-clip">
      {/*
        ⚠️ 这里刻意**不写** `initial={false}`（曾经写过，是一处"只在硬刷新时发作"
        的全局回归，排查成本极高，别再写回去）。

        `AnimatePresence` 的 `initial` 不是"只管自己的入场"，它会经 PresenceContext
        下发给**整棵子树**。framer-motion 12.38 的判定在
        `motion/utils/use-visual-state.mjs` 的 `makeLatestValues()`：

            let isInitialAnimationBlocked = presenceContext
              ? presenceContext.initial === false : false;
            isInitialAnimationBlocked = isInitialAnimationBlocked || initial === false;
            const variantToSet = isInitialAnimationBlocked ? animate : initial;

        注意 `variantToSet` —— 被拦下时组件会**直接以 `animate` 的值作为起点**
        （配合 `animation-state.mjs` 里 `blockInitialAnimation` 把 shouldAnimateType
        置 false）。也就是说它不是"不播动画"，而是"从终态开始"，
        因此**连手动写 `initial={{ opacity: 0 }}` 都救不回来**（自己的 initial 被整段丢弃）。

        更要命的是它不会自愈：`PresenceChild` 承载 `initial` 的 context 由 useMemo 产出，
        依赖是 `[isPresent, presenceChildren, onExitComplete]` —— **不含 `initial`**，
        所以首个路由那个 PresenceChild 会永久持有 `initial: false`。
        于是硬刷新进入的任何页面，其子树内所有 motion 组件的入场动画都被静默跳过，
        之后数据到达才挂载的那些（如侧栏会话分组）同样被跳过 —— 因为它们是在
        **自己的挂载时刻**读这个 context，而它一直是 false。

        影响面：`PageEntrance` 是全站 15 个页面的内容入场出口，`RevealList`、
        侧栏会话分组等都在其内。症状是"数据一到就整块砸出来"，像硬切一帧。

        为什么以前没被发现：**只有硬刷新会这样**。客户端路由切换时
        `isInitialRender.current` 已为 false，新的 PresenceChild 拿到的是
        `initial: undefined`，一切正常（见 index.mjs：
        `initial: !isInitialRender.current || initial ? undefined : false`）。
        "路由切换对、刷新不对"这种差异极难归因，所以它躺了很久。

        结论：这里只写 `initial={false}` 就能达到"路由壳首屏不播入场"的目的，
        但它**没有局部语义** —— 一旦写上，整棵子树的入场动画就全废了。二者无法兼得，
        所以取舍如下：**放弃"首屏不给路由壳播入场"，换回全站子树的入场动画。**

        为什么这个取舍是划算的：
        - 路由壳的入场只是 `route.shell`（opacity 0→1，约 200ms）。首屏时它几乎必然
          被 `RouteLoading`（`fill="viewport"` 的 LoadingState）盖住 —— 鉴权要先发一次
          请求、页面 chunk 要先下载，这两件事都比 200ms 长；等真正的内容出现时，
          路由壳早已淡入完毕。因此视觉上几乎无差异。
        - 反过来，子树入场动画的缺失是**实打实可见**的：数据到达时整块硬切。
        - 且这样"首屏"与"路由切换"的动效完全一致 —— 首屏不再是一种特例。

        ⚠️ 副作用（如需调整，改这里即可）：首屏若恰好"鉴权已就绪 + chunk 已缓存"
        （例如暖缓存的硬刷新），整页会看到一次约 200ms 的淡入。这是**有意保留**的，
        与路由切换的表现一致；不想要的话，只能在路由壳上单独做首帧抑制，
        而那需要引入"首帧标记"（ref 读值会被 react-hooks/refs 拦，
        effect 里 setState 会被 react-hooks/set-state-in-effect 拦），
        代价明显高于收益。
      */}
      <AnimatePresence
        mode="popLayout"
        // 退场正常完成时撤销看门狗，避免误报。
        onExitComplete={clearExitWatchdog}
      >
        <motion.div
          key={routeKey}
          variants={routeStates}
          initial="initial"
          animate="animate"
          exit="exit"
          className="h-full w-full"
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

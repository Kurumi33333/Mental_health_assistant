import { useMemo } from 'react';
import { useReducedMotion } from 'framer-motion';
import { FRAMER_MOTION } from '@/lib/motion-config';

/**
 * 全站动效偏好统一出口。
 *
 * 约束：
 * 1. Framer Motion 与页面级 reveal 统一从这里读取 reduced motion 状态。
 * 2. 非必要动效（位移、stagger、循环）在 reduced motion 下默认关闭。
 */
export function useMotionPreferences() {
  const prefersReducedMotion = useReducedMotion();

  return useMemo(
    () => ({
      prefersReducedMotion,
      allowTransformMotion: !prefersReducedMotion,
      allowStaggerMotion: !prefersReducedMotion,
      allowLoopMotion: !prefersReducedMotion,
      reducedDuration: FRAMER_MOTION.reducedMotion.duration,
      reducedEase: FRAMER_MOTION.easing.gentle,
    }),
    [prefersReducedMotion],
  );
}

/**
 * `entrance.fade` 的 **reduced-motion 归一版**预设。
 *
 * 「同位置的淡入淡出」是复用度最高的一种动效，本项目有两处落点（`StateSwap`、
 * `HeatmapTooltip`）。两处都必须处理 reduced motion，而这种「忘了写 reduced 分支」
 * 的错误在代码里看不出来（动画照跑，只是没照顾偏好），所以把它抽成唯一出口，
 * 而不是在每个调用点各抄一份。
 *
 * 返回 `{ initial, animate, exit, transition }` 四件套，可直接展开到 `motion.*` 上。
 * 注意它**只动 opacity**：调用方若自带 `style.transform`（例如 fixed 浮层的
 * `translateY(-100%)`），不会被覆盖。
 */
export function useEntranceFade() {
  const { prefersReducedMotion, reducedDuration, reducedEase } = useMotionPreferences();

  return useMemo(
    () =>
      prefersReducedMotion
        ? {
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            exit: { opacity: 0 },
            transition: { duration: reducedDuration, ease: reducedEase },
          }
        : FRAMER_MOTION.entrance.fade,
    [prefersReducedMotion, reducedDuration, reducedEase],
  );
}

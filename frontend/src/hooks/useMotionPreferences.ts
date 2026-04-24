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

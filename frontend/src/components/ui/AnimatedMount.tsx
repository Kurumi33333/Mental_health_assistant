import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CHAT_UX } from '@/lib/chat-ux-config';
import { MOTION_FOUNDATION } from '@/lib/motion-config';

export interface AnimatedMountProps {
  children: ReactNode;
  direction?: 'up' | 'down' | 'left' | 'right';
  delay?: number;
  isNew?: boolean;
}

const getOffset = (direction: NonNullable<AnimatedMountProps['direction']>) => {
  const distance = MOTION_FOUNDATION.distance.normalY;

  switch (direction) {
    case 'down':
      return { x: 0, y: -distance };
    case 'left':
      return { x: distance, y: 0 };
    case 'right':
      return { x: -distance, y: 0 };
    case 'up':
    default:
      return { x: 0, y: distance };
  }
};

export function AnimatedMount({ children, direction = 'up', delay = 0, isNew = true }: AnimatedMountProps) {
  const prefersReducedMotion = useReducedMotion();

  if (!isNew) return <>{children}</>;

  if (prefersReducedMotion) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{
          duration: CHAT_UX.mountMotion.reducedDuration,
          ease: CHAT_UX.mountMotion.ease,
          delay: delay / CHAT_UX.mountMotion.delayDivisor,
        }}
      >
        {children}
      </motion.div>
    );
  }

  const offset = getOffset(direction);

  return (
    <motion.div
      initial={{ opacity: 0, x: offset.x, y: offset.y }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{
        duration: CHAT_UX.mountMotion.duration,
        ease: CHAT_UX.mountMotion.ease,
        delay: delay / CHAT_UX.mountMotion.delayDivisor,
      }}
    >
      {children}
    </motion.div>
  );
}

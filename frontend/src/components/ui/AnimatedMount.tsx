import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { CHAT_UX } from '@/lib/chat-ux-config';
import { FRAMER_MOTION, MOTION_FOUNDATION } from '@/lib/motion-config';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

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
  const { prefersReducedMotion } = useMotionPreferences();

  if (!isNew) return <>{children}</>;

  if (prefersReducedMotion) {
    return (
      <motion.div
        initial={FRAMER_MOTION.reducedMotion.message.initial}
        animate={FRAMER_MOTION.reducedMotion.message.animate}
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
      initial={{
        ...FRAMER_MOTION.chatMotion.message.mount.hidden,
        x: offset.x,
        y: offset.y,
      }}
      animate={{
        ...FRAMER_MOTION.chatMotion.message.mount.visible,
        x: 0,
        y: 0,
        scale: 1,
        opacity: 1,
      }}
      transition={{
        ...FRAMER_MOTION.chatMotion.message.mount.visible.transition,
        delay: delay / CHAT_UX.mountMotion.delayDivisor,
      }}
    >
      {children}
    </motion.div>
  );
}

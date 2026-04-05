import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export interface AnimatedMountProps {
  children: ReactNode;
  direction?: 'up' | 'down' | 'left' | 'right';
  delay?: number;
  isNew?: boolean;
}

const getOffset = (direction: NonNullable<AnimatedMountProps['direction']>) => {
  switch (direction) {
    case 'down':
      return { x: 0, y: -8 };
    case 'left':
      return { x: 8, y: 0 };
    case 'right':
      return { x: -8, y: 0 };
    case 'up':
    default:
      return { x: 0, y: 8 };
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
        transition={{ duration: 0.1, ease: [0.16, 1, 0.3, 1], delay: delay / 1000 }}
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
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1], delay: delay / 1000 }}
    >
      {children}
    </motion.div>
  );
}

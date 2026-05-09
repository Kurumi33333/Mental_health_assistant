import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FRAMER_MOTION } from '@/lib/motion-config';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

interface PageTransitionProps {
  children: ReactNode;
  routeKey: string;
}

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

  return (
    <div className="h-full w-full overflow-hidden">
      <AnimatePresence initial={false} mode="popLayout">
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

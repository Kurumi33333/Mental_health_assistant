import { MOTION } from '@/lib/design-system';

function msToSeconds(msValue: string): number {
  const parsed = Number.parseFloat(msValue.replace('ms', '').trim());
  return Number.isFinite(parsed) ? parsed / 1000 : 0;
}

const EASE_STANDARD = [0.16, 1, 0.3, 1] as const;
const EASE_GENTLE = [0.22, 1, 0.36, 1] as const;

export const FRAMER_MOTION = {
  time: {
    msPerSecond: 1000,
    fastSeconds: msToSeconds(MOTION.duration.fast),
    normalSeconds: msToSeconds(MOTION.duration.normal),
    slowSeconds: msToSeconds(MOTION.duration.slow),
  },
  easing: {
    standard: EASE_STANDARD,
    gentle: EASE_GENTLE,
  },
  chat: {
    welcome: {
      initial: { scale: 0.8, opacity: 0 },
      animate: { scale: 1, opacity: 1 },
      transition: {
        duration: 0.32,
        ease: EASE_STANDARD,
      },
      suggestionDelayStepMs: 80,
    },
    welcomeBubble: {
      floatOffsetY: [0, -4, 0, 3, 0],
      floatScale: [1, 1.012, 1, 0.994, 1],
      floatRotate: [0, -0.45, 0, 0.35, 0],
      floatDurationSeconds: msToSeconds(MOTION.duration.slow) * 4,
      enterDurationSeconds: msToSeconds(MOTION.duration.normal),
      loopDelayStepSeconds: 0.28,
    },
    welcomePhysics: {
      playfieldHeightPx: 340,
      wallThicknessPx: 48,
      bubbleRadiiPx: [76, 72, 78, 74],
      restitution: 0.9,
      friction: 0.01,
      frictionAir: 0.008,
      initialVelocity: 2.2,
      impulseIntervalMs: 900,
      impulseForce: 0.0014,
    },
    welcomeBubbleBreathing: {
      scale: [1, 1.03, 1],
      opacity: [0.93, 1, 0.93],
      highlightOpacity: [0.42, 0.62, 0.42],
      durationSeconds: msToSeconds(MOTION.duration.slow) * 2.2,
    },
    mount: {
      reducedDuration: 0.1,
      duration: msToSeconds(MOTION.duration.normal),
      ease: EASE_STANDARD,
    },
    threadReveal: {
      duration: msToSeconds(MOTION.duration.slow),
      ease: 'easeOut' as const,
    },
    conversationListItem: {
      duration: msToSeconds(MOTION.duration.fast),
    },
  },
  stagger: {
    analyticsCardDelayMs: 80,
    assessmentListCardDelayMs: 50,
  },
  aurora: {
    primary: {
      duration: 10,
      ease: 'linear' as const,
    },
    secondary: {
      duration: 15,
      ease: 'easeInOut' as const,
    },
    tertiary: {
      duration: 12,
      ease: 'easeInOut' as const,
    },
  },
} as const;

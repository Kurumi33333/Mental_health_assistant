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
      playfieldHeightPx: 340,// 迎新气泡运动场地高度，需配合组件内的绝对定位调整
      wallThicknessPx: 55,// 碰撞墙厚度，增大该值可避免气泡在边界处卡住
      bubbleRadiiPx: [76, 72, 78, 74],// 气泡半径范围，随机取值增加运动多样性
      restitution: 10,// 碰撞弹性，接近1时碰撞更有弹性，接近0时更像粘球
      friction: 0.01,// 摩擦力，增大该值可让气泡更快停下来，减小该值可让气泡持续运动
      frictionAir: 0.013,// 空气阻力，增大该值可让气泡更快停下来，减小该值可让气泡持续运动
      initialVelocity: 1,// 初始速度，增大该值可让气泡飞得更快更远，减小该值可让气泡更温和地展开
      maxSpeed: 0.96,// 速度上限，增大该值可让气泡飞得更快，减小该值可让气泡运动更受控
      wanderForce: 0.00042,// 基础游走推力，决定泡泡持续漂移的强度
      wanderJitterForce: 0.003,// 游走推力波动幅度，增加后随机感更强
      wanderFrequencyHz: 1,// 游走主频，越低越平滑，越高越活跃
      wanderEnvelopeHz: 0.06,// 推力包络频率，控制快慢节奏变化
      centerPullForce: 0.0001,// 轻微回中心力，避免泡泡长期贴边滑行
    },
    mount: {
      reducedDuration: 0.1,
      duration: msToSeconds(MOTION.duration.normal),
      ease: EASE_STANDARD,
    },
    threadReveal: {
      duration: msToSeconds(MOTION.duration.slow),
      ease: EASE_STANDARD,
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

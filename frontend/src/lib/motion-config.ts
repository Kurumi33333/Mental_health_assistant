import { MOTION, TRANSITIONS } from '@/lib/design-system';

function msToSeconds(msValue: string): number {
  const parsed = Number.parseFloat(msValue.replace('ms', '').trim());
  return Number.isFinite(parsed) ? parsed / 1000 : 0;
}

const MS_PER_SECOND = 1000;
const EASE_STANDARD = [0.16, 1, 0.3, 1] as const;
const EASE_GENTLE = [0.22, 1, 0.36, 1] as const;
const ROUTE_EXIT_MAX_LEAD_MS = 150;

export const MOTION_FOUNDATION = {
  time: {
    msPerSecond: MS_PER_SECOND,
    durationMs: {
      instant: MOTION.duration.instant,
      fast: MOTION.duration.fast,
      normal: MOTION.duration.normal,
      slow: MOTION.duration.slow,
      xslow: MOTION.duration.xslow,
    },
    durationSeconds: {
      fast: msToSeconds(MOTION.duration.fast),
      normal: msToSeconds(MOTION.duration.normal),
      slow: msToSeconds(MOTION.duration.slow),
      xslow: msToSeconds(MOTION.duration.xslow),
    },
  },
  easing: {
    standard: EASE_STANDARD,
    gentle: EASE_GENTLE,
    cssStandard: TRANSITIONS.ease,
    cssSoft: MOTION.easing.soft,
  },
  distance: {
    subtleY: 6,
    normalY: 8,
    lateral: 12,
    hoverShiftX: 2,
    scaleGentle: 0.985,
    scaleSoft: 0.98,
  },
  stagger: {
    analyticsCardDelayMs: 80,
    assessmentListCardDelayMs: 50,
    chatSuggestionChildrenSeconds: 0.04,
    chatSuggestionItemSeconds: 0.06,
  },
    framer: {
      route: {
        shell: {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          exit: { opacity: 0 },
          transition: {
            duration: msToSeconds(MOTION.duration.fast),
            ease: EASE_GENTLE,
          },
        },
        maxExitLeadSeconds: ROUTE_EXIT_MAX_LEAD_MS / MS_PER_SECOND,
      },
      page: {
        container: {
          hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: {
            when: 'beforeChildren' as const,
            staggerChildren: 0.08,
            delayChildren: 0.04,
            },
          },
        },
        sequence: {
          fast: {
            staggerChildren: 0.05,
            delayChildren: 0.02,
          },
          normal: {
            staggerChildren: 0.08,
            delayChildren: 0.04,
          },
          slow: {
            staggerChildren: 0.11,
            delayChildren: 0.06,
          },
        },
        item: {
          slide: {
            hidden: { opacity: 0, y: 10 },
            visible: {
            opacity: 1,
            y: 0,
            transition: {
              duration: msToSeconds(MOTION.duration.slow),
              ease: EASE_GENTLE,
            },
          },
        },
        fade: {
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: {
              duration: msToSeconds(MOTION.duration.normal),
              ease: EASE_GENTLE,
            },
          },
        },
        zoom: {
          hidden: { opacity: 0, scale: 0.985 },
          visible: {
            opacity: 1,
            scale: 1,
            transition: {
              duration: msToSeconds(MOTION.duration.normal),
              ease: EASE_STANDARD,
            },
          },
        },
      },
      fade: {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: {
          duration: msToSeconds(MOTION.duration.normal),
          ease: EASE_GENTLE,
        },
      },
    },
    cardList: {
      container: {
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: {
            when: 'beforeChildren' as const,
            staggerChildren: 0.09,
            delayChildren: 0.05,
          },
        },
      },
      item: {
        hidden: { opacity: 0, y: 12, scale: 0.985 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: {
            duration: msToSeconds(MOTION.duration.slow),
            ease: EASE_GENTLE,
          },
        },
      },
      emphasisItem: {
        hidden: { opacity: 0, y: 14, scale: 0.982 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: {
            duration: msToSeconds(MOTION.duration.slow),
            ease: EASE_STANDARD,
          },
        },
      },
    },
    chat: {
      welcome: {
        container: {
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: {
              when: 'beforeChildren' as const,
              staggerChildren: 0.12,
              delayChildren: 0.04,
            },
          },
        },
        icon: {
          hidden: { opacity: 0, scale: 0.84, y: 10 },
          visible: {
            opacity: 1,
            scale: 1,
            y: 0,
            transition: {
              duration: msToSeconds(MOTION.duration.slow),
              ease: EASE_STANDARD,
            },
          },
        },
        copy: {
          hidden: { opacity: 0, y: 8 },
          visible: {
            opacity: 1,
            y: 0,
            transition: {
              duration: msToSeconds(MOTION.duration.normal),
              ease: EASE_GENTLE,
            },
          },
        },
        board: {
          hidden: { opacity: 0, y: 12, scale: 0.988 },
          visible: {
            opacity: 1,
            y: 0,
            scale: 1,
            transition: {
              duration: msToSeconds(MOTION.duration.slow),
              ease: EASE_GENTLE,
            },
          },
        },
      },
      thread: {
        welcomeFade: {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          exit: { opacity: 0, y: -6 },
          transition: {
            duration: msToSeconds(MOTION.duration.slow),
            ease: EASE_GENTLE,
          },
        },
        messagesReveal: {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: msToSeconds(MOTION.duration.slow),
            ease: EASE_STANDARD,
          },
        },
        suggestions: {
          container: {
            hidden: { opacity: 0 },
            show: {
              opacity: 1,
              transition: {
                staggerChildren: 0.08,
                delayChildren: 0.05,
              },
            },
          },
          item: {
            hidden: { opacity: 0, x: -4, y: 6 },
            show: {
              opacity: 1,
              x: 0,
              y: 0,
              transition: {
                duration: msToSeconds(MOTION.duration.normal),
                ease: EASE_GENTLE,
              },
            },
          },
        },
      },
      message: {
        mount: {
          hidden: { opacity: 0, y: 10, scale: 0.992 },
          visible: {
            opacity: 1,
            y: 0,
            scale: 1,
            transition: {
              duration: msToSeconds(MOTION.duration.normal),
              ease: EASE_STANDARD,
            },
          },
        },
      },
      conversationList: {
        group: {
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: {
              when: 'beforeChildren' as const,
              staggerChildren: 0.06,
              delayChildren: 0.03,
            },
          },
        },
        header: {
          hidden: { opacity: 0, x: -6 },
          visible: {
            opacity: 1,
            x: 0,
            transition: {
              duration: msToSeconds(MOTION.duration.fast),
              ease: EASE_GENTLE,
            },
          },
        },
        item: {
          hidden: { opacity: 0, x: -10 },
          visible: {
            opacity: 1,
            x: 0,
            transition: {
              duration: msToSeconds(MOTION.duration.normal),
              ease: EASE_STANDARD,
            },
          },
          exit: {
            opacity: 0,
            x: -8,
            transition: {
              duration: msToSeconds(MOTION.duration.fast),
              ease: EASE_GENTLE,
            },
          },
        },
      },
      },
      entrance: {
        fade: {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: {
          duration: msToSeconds(MOTION.duration.normal),
          ease: EASE_STANDARD,
        },
      },
      fadeUp: {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -8 },
        transition: {
          duration: msToSeconds(MOTION.duration.normal),
          ease: EASE_STANDARD,
        },
      },
      fadeDown: {
        initial: { opacity: 0, y: -8 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: 8 },
        transition: {
          duration: msToSeconds(MOTION.duration.normal),
          ease: EASE_STANDARD,
        },
      },
      scaleIn: {
        initial: { opacity: 0, scale: 0.98 },
        animate: { opacity: 1, scale: 1 },
        exit: { opacity: 0, scale: 0.98 },
        transition: {
          duration: msToSeconds(MOTION.duration.normal),
          ease: EASE_STANDARD,
        },
      },
      slideInRight: {
        initial: { x: 12, opacity: 0 },
        animate: { x: 0, opacity: 1 },
        exit: { x: 12, opacity: 0 },
        transition: {
          duration: msToSeconds(MOTION.duration.slow),
          ease: EASE_STANDARD,
        },
      },
      slideInLeft: {
        initial: { x: -12, opacity: 0 },
        animate: { x: 0, opacity: 1 },
        exit: { x: -12, opacity: 0 },
        transition: {
          duration: msToSeconds(MOTION.duration.slow),
          ease: EASE_STANDARD,
        },
      },
    },
      feedback: {
        hoverShiftX: 2,
        hoverShiftDuration: msToSeconds(MOTION.duration.fast),
      },
      listReveal: {
        firstMount: {
          replayPolicy: 'mount-once' as const,
          container: {
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: {
                when: 'beforeChildren' as const,
                staggerChildren: 0.09,
                delayChildren: 0.04,
              },
            },
          },
          item: {
            hidden: { opacity: 0, y: 12, scale: 0.985 },
            visible: {
              opacity: 1,
              y: 0,
              scale: 1,
              transition: {
                duration: msToSeconds(MOTION.duration.slow),
                ease: EASE_GENTLE,
              },
            },
          },
          emphasisItem: {
            hidden: { opacity: 0, y: 14, scale: 0.982 },
            visible: {
              opacity: 1,
              y: 0,
              scale: 1,
              transition: {
                duration: msToSeconds(MOTION.duration.slow),
                ease: EASE_STANDARD,
              },
            },
          },
        },
        refresh: {
          initial: { opacity: 0.86 },
          animate: { opacity: 1 },
          transition: {
            duration: msToSeconds(MOTION.duration.fast),
            ease: EASE_GENTLE,
          },
        },
      },
      reducedMotion: {
        duration: msToSeconds(MOTION.duration.fast),
        route: {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          exit: { opacity: 0 },
        },
        page: {
          container: {
            hidden: { opacity: 1 },
            visible: {
              opacity: 1,
              transition: {
                when: 'beforeChildren' as const,
                staggerChildren: 0,
                delayChildren: 0,
              },
            },
          },
          item: {
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: {
                duration: msToSeconds(MOTION.duration.fast),
                ease: EASE_GENTLE,
              },
            },
          },
        },
        list: {
          container: {
            hidden: { opacity: 1 },
            visible: {
              opacity: 1,
              transition: {
                when: 'beforeChildren' as const,
                staggerChildren: 0,
                delayChildren: 0,
              },
            },
          },
          item: {
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: {
                duration: msToSeconds(MOTION.duration.fast),
                ease: EASE_GENTLE,
              },
            },
          },
        },
        message: {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
        },
      },
    },
  css: {
    transitions: {
      default: 'transition-[background-color,border-color,color,box-shadow,transform,opacity] motion-duration-normal motion-ease-out',
      colors: 'transition-[color,background-color,border-color] motion-duration-normal motion-ease-out',
      transform: 'transition-transform motion-duration-normal motion-ease-out',
      opacity: 'transition-opacity motion-duration-normal motion-ease-out',
      fast: 'transition-[background-color,border-color,color,box-shadow,transform,opacity] motion-duration-fast motion-ease-out',
      slow: 'transition-[background-color,border-color,color,box-shadow,transform,opacity] motion-duration-slow motion-ease-out',
    },
    hover: {
      iconButton: {
        className: 'transition-[transform,background-color,border-color,color,box-shadow,opacity] motion-duration-fast motion-ease-out',
        hover: 'hover:-translate-y-px hover:scale-[1.02]',
        active: 'active:translate-y-0 active:scale-[0.985]',
      },
      card: {
        className: 'transition-[transform,border-color,box-shadow] motion-duration-normal motion-ease-out',
        hover: 'hover:-translate-y-1 hover:scale-[1.01] border-border shadow-[var(--shadow-card-hover)]',
        active: 'active:translate-y-0 active:scale-[0.992]',
        groupActive: 'group-active:translate-y-0 group-active:scale-[0.992]',
      },
      cardSubtle: {
        className: 'transition-[transform,background-color,border-color,box-shadow,color] motion-duration-normal motion-ease-out',
        hover: 'hover:-translate-y-0.5 hover:scale-[1.008]',
        active: 'active:translate-y-0 active:scale-[0.994]',
        groupActive: 'group-active:translate-y-0 group-active:scale-[0.994]',
      },
      button: {
        className: 'transition-[transform,background-color,box-shadow,border-color,color] motion-duration-normal motion-ease-out',
        hover: 'hover:-translate-y-px hover:shadow-[var(--shadow-card-hover)]',
        active: 'active:translate-y-0 active:scale-[0.99]',
      },
      floatingButton: {
        className: 'transition-[background-color,transform,box-shadow,border-color,color,opacity] motion-duration-fast motion-ease-out',
        hover: 'hover:scale-[1.06] hover:bg-card/95 hover:shadow-[var(--shadow-card-hover)]',
        active: 'active:scale-[0.96]',
      },
      heatmapCell: {
        className: 'transition-[transform,opacity,box-shadow,background-color,border-color] motion-duration-normal motion-ease-out',
        hover: 'hover:scale-[1.08] hover:ring-2 hover:ring-primary/35 hover:ring-offset-1 hover:ring-offset-background hover:z-10',
        emptyHover: 'hover:border-primary/40 hover:bg-muted/55',
        active: 'active:scale-[0.98]',
        focus: 'focus-visible:ring-2 focus-visible:ring-primary/35 focus-visible:ring-offset-1 focus-visible:ring-offset-background focus-visible:z-10',
      },
      messageActions: {
        className: 'transition-[transform,opacity] motion-duration-fast motion-ease-out',
        hover: 'group-hover:-translate-y-px group-hover:opacity-100',
      },
    },
  },
} as const;

export const FRAMER_MOTION = {
  time: {
    msPerSecond: MOTION_FOUNDATION.time.msPerSecond,
    fastSeconds: MOTION_FOUNDATION.time.durationSeconds.fast,
    normalSeconds: MOTION_FOUNDATION.time.durationSeconds.normal,
    slowSeconds: MOTION_FOUNDATION.time.durationSeconds.slow,
  },
  easing: {
    standard: MOTION_FOUNDATION.easing.standard,
    gentle: MOTION_FOUNDATION.easing.gentle,
  },
  duration: MOTION_FOUNDATION.time.durationSeconds,
  entrance: MOTION_FOUNDATION.framer.entrance,
  feedback: MOTION_FOUNDATION.framer.feedback,
  page: MOTION_FOUNDATION.framer.page,
  route: MOTION_FOUNDATION.framer.route,
  cardList: MOTION_FOUNDATION.framer.cardList,
  listReveal: MOTION_FOUNDATION.framer.listReveal,
  reducedMotion: MOTION_FOUNDATION.framer.reducedMotion,
  chatMotion: MOTION_FOUNDATION.framer.chat,
  chat: {
    welcome: {
      initial: { scale: 0.8, opacity: 0 },
      animate: { scale: 1, opacity: 1 },
      transition: {
        duration: 0.32,
        ease: EASE_STANDARD,
      },
      suggestionDelayStepMs: MOTION_FOUNDATION.stagger.analyticsCardDelayMs,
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
      safeInsetPx: 32,// 泡泡运动安全区，预留阴影空间，避免阴影贴到裁剪边界形成硬边
      wallThicknessPx: 55,// 碰撞墙厚度，增大该值可避免气泡在边界处卡住
      bubbleRadiiPx: [76, 72, 78, 74],// 气泡半径范围，随机取值增加运动多样性
      restitution: 0.82,// 碰撞弹性，低于1可避免硬弹跳，让碰撞更柔和
      friction: 0.02,// 摩擦力，增大后减少僵硬反复弹跳
      frictionAir: 0.032,// 空气阻力，控制漂移速度，提升舒缓感
      initialVelocity: 0.42,// 初始速度，降低起步冲击感
      maxSpeed: 0.42,// 速度上限，限制泡泡快速横穿造成的机械感
      wanderForce: 0.00016,// 基础游走推力，保持轻微持续漂移
      wanderJitterForce: 0.00082,// 游走推力波动幅度，降低突发加速度
      wanderFrequencyHz: 0.28,// 游走主频，降低后运动更慢更平滑
      wanderEnvelopeHz: 0.035,// 推力包络频率，形成更长周期的呼吸式节奏
      centerPullForce: 0.00018,// 轻微回中心力，避免泡泡长期贴边滑行
      visualLerp: 0.12,// 视觉位置追踪物理目标的平滑系数，降低刚体修正带来的顿挫
      softRepelDistancePx: 18,// 泡泡之间提前避让的距离，减少硬碰撞
      softRepelForce: 0.00018,// 泡泡之间软排斥力，保持轻柔分离
      edgeSoftZonePx: 48,// 接近边界时提前转向的软边界区域
      edgeSoftForce: 0.00028,// 软边界回推力，减少撞墙反弹感
      speedSoftLimitStartRatio: 0.72,// 速度接近上限前开始软阻尼，避免突然截断
      speedSoftDamping: 0.24,// 速度软阻尼强度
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
    analyticsCardDelayMs: MOTION_FOUNDATION.stagger.analyticsCardDelayMs,
    assessmentListCardDelayMs: MOTION_FOUNDATION.stagger.assessmentListCardDelayMs,
  },
} as const;

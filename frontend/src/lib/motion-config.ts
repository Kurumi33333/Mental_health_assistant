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
    /**
     * 时间轴（ProfilePage 测评历史 / MoodPage 最近打卡）逐条入场的步长与**封顶步数**。
     *
     * ⚠️ 为什么需要封顶：`staggerChildren` 是「每项 +step」的线性叠加，测评历史条数没有上界，
     * 30 条就会让最后一条等 30×0.06 ≈ 1.8s 才出现。封顶后「前 6 条依次进入、其余同时收尾」，
     * 观感仍是逐条入场，但总时长恒定。
     */
    timelineItemStaggerSeconds: 0.06,
    timelineItemStaggerMaxSteps: 6,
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
        // ⚠️ 这里曾有 `refresh: { initial/animate/transition }`，用于「同一路由内刷新时的
        //    半透明降级」。**已删除**：降级现在完全由 RevealList 外层 div 的
        //    `transition-opacity` + `opacity-50` 承担 —— framer 会把 opacity 写进行内样式，
        //    和工具类的 `opacity-50` 抢同一个属性，两套并存只会互相覆盖（详见 Animations.tsx
        //    里 RevealList 的注释）。留着它只会误导后来者。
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
        hover: 'hover:-translate-y-1 hover:scale-[1.01] hover:border-border hover:shadow-card-hover',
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
        hover: 'hover:-translate-y-px hover:shadow-card-hover',
        active: 'active:translate-y-0 active:scale-[0.99]',
      },
      floatingButton: {
        className: 'transition-[background-color,transform,box-shadow,border-color,color,opacity] motion-duration-fast motion-ease-out',
        hover: 'hover:scale-[1.06] hover:bg-card/95 hover:shadow-card-hover',
        active: 'active:scale-[0.96]',
      },
      heatmapCell: {
        className: 'transition-[transform,opacity,box-shadow,background-color,border-color] motion-duration-normal motion-ease-out',
        hover: 'hover:scale-[1.08] hover:ring-2 hover:ring-primary/35 hover:ring-offset-1 hover:ring-offset-background hover:z-10',
        emptyHover: 'hover:border-primary/40 hover:bg-muted/55',
        active: 'active:scale-[0.98]',
        focus: 'focus-visible:ring-2 focus-visible:ring-primary/35 focus-visible:ring-offset-1 focus-visible:ring-offset-background focus-visible:z-10',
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
    timelineItemStaggerSeconds: MOTION_FOUNDATION.stagger.timelineItemStaggerSeconds,
    timelineItemStaggerMaxSteps: MOTION_FOUNDATION.stagger.timelineItemStaggerMaxSteps,
  },
} as const;

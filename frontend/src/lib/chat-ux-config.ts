import { FRAMER_MOTION, MOTION_FOUNDATION } from '@/lib/motion-config';

export const CHAT_UX = {
  thinkingIndicatorDelayMs: 600,
  runtime: {
    stopHintText: '已停止生成',
    stopHintSeparator: '\n\n',
    stopMessageIdOffset: 2,
    assistantTempMessageIdOffset: 1,
    suggestedDisabledKeyword: 'suggested questions is disabled',
    suggestedFetchOnComplete: true,
    clearSuggestionsOnConversationSwitch: true,
    maxSuggestedQuestions: 3,
    enableDebugLogs: false,
    warnOnStopRemoteFailure: true,
    warnOnSuggestedFetchFailure: true,
  },
  bubbleMotion: {
    initial: { opacity: 0, scale: MOTION_FOUNDATION.distance.scaleGentle, y: 7 },
    animate: { opacity: 1, scale: 1, y: 0 },
    transition: {
      duration: FRAMER_MOTION.chat.threadReveal.duration,
      ease: FRAMER_MOTION.easing.gentle,
    },
  },
  suggestionMotion: {
    list: {
      staggerChildren: MOTION_FOUNDATION.stagger.chatSuggestionItemSeconds,
      delayChildren: MOTION_FOUNDATION.stagger.chatSuggestionChildrenSeconds,
    },
    item: {
      initial: { opacity: 0, y: MOTION_FOUNDATION.distance.subtleY },
      animate: { opacity: 1, y: 0 },
      transition: {
        duration: FRAMER_MOTION.time.normalSeconds,
        ease: FRAMER_MOTION.easing.gentle,
      },
      hoverShiftX: FRAMER_MOTION.feedback.hoverShiftX,
      hoverDuration: FRAMER_MOTION.feedback.hoverShiftDuration,
    },
  },
  welcomeMotion: {
    icon: FRAMER_MOTION.chat.welcome,
    suggestionDelayStepMs: FRAMER_MOTION.chat.welcome.suggestionDelayStepMs,
    bubble: FRAMER_MOTION.chat.welcomeBubble,
    physics: FRAMER_MOTION.chat.welcomePhysics,
  },
  mountMotion: {
    delayDivisor: FRAMER_MOTION.time.msPerSecond,
    reducedDuration: FRAMER_MOTION.chat.mount.reducedDuration,
    duration: FRAMER_MOTION.chat.mount.duration,
    ease: FRAMER_MOTION.chat.mount.ease,
  },
  conversationListMotion: {
    duration: FRAMER_MOTION.chat.conversationListItem.duration,
  },
  threadMotion: {
    reveal: FRAMER_MOTION.chat.threadReveal,
  },
} as const;

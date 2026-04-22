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
    list: FRAMER_MOTION.chatMotion.thread.suggestions.container.show.transition,
    item: {
      initial: FRAMER_MOTION.chatMotion.thread.suggestions.item.hidden,
      animate: {
        opacity: FRAMER_MOTION.chatMotion.thread.suggestions.item.show.opacity,
        x: FRAMER_MOTION.chatMotion.thread.suggestions.item.show.x,
        y: FRAMER_MOTION.chatMotion.thread.suggestions.item.show.y,
      },
      transition: FRAMER_MOTION.chatMotion.thread.suggestions.item.show.transition,
      hoverShiftX: FRAMER_MOTION.feedback.hoverShiftX,
      hoverDuration: FRAMER_MOTION.feedback.hoverShiftDuration,
    },
  },
  welcomeMotion: {
    icon: FRAMER_MOTION.chatMotion.welcome.icon,
    container: FRAMER_MOTION.chatMotion.welcome.container,
    copy: FRAMER_MOTION.chatMotion.welcome.copy,
    board: FRAMER_MOTION.chatMotion.welcome.board,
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
    group: FRAMER_MOTION.chatMotion.conversationList.group,
    header: FRAMER_MOTION.chatMotion.conversationList.header,
    item: FRAMER_MOTION.chatMotion.conversationList.item,
  },
  threadMotion: {
    reveal: FRAMER_MOTION.chat.threadReveal,
    welcome: FRAMER_MOTION.chatMotion.thread.welcomeFade,
    messages: FRAMER_MOTION.chatMotion.thread.messagesReveal,
  },
} as const;

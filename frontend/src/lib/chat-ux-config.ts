export const CHAT_UX = {
  thinkingIndicatorDelayMs: 600,
  runtime: {
    stopHintText: '已停止生成',
    stopMessageIdOffset: 2,
    suggestedDisabledKeyword: 'suggested questions is disabled',
    maxSuggestedQuestions: 3,
    enableDebugLogs: false,
  },
  bubbleMotion: {
    initial: { opacity: 0, scale: 0.985, y: 7 },
    animate: { opacity: 1, scale: 1, y: 0 },
    transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const },
  },
  suggestionMotion: {
    list: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
    item: {
      initial: { opacity: 0, y: 6 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const },
      hoverShiftX: 2,
      hoverDuration: 0.14,
    },
  },
} as const;

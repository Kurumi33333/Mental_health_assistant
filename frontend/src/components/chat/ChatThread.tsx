/**
 * 自定义 assistant-ui Thread 组件
 *
 * 完全基于 assistant-ui 原语 (primitives) 构建。
 */

import { type FC, type ReactNode } from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion';
import {
  ThreadPrimitive,
  AuiIf,
  useMessage,
  useThread,
} from '@assistant-ui/react';
import { AssistantMessageBubble, UserMessageBubble } from '@/components/chat/MessageBubble';
import { GrokComposer } from '@/components/chat/GrokComposer';
import { WelcomeScreen } from '@/components/chat/WelcomeScreen';
import { AnimatedMount } from '@/components/ui/AnimatedMount';
import { Button } from '@/components/ui/button';
import { CHAT_UX } from '@/lib/chat-ux-config';
import { MOTION_FOUNDATION } from '@/lib/motion-config';
import { cn } from '@/lib/utils';
import {
  ArrowDown,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  可复用：建议文本柔和入场动画                                         */
/* ------------------------------------------------------------------ */
const suggestionListMotion = {
  hidden: CHAT_UX.threadMotion.messages.initial,
  show: CHAT_UX.suggestionMotion.list ? { opacity: 1, transition: CHAT_UX.suggestionMotion.list } : { opacity: 1 },
};

const suggestionItemMotion = {
  hidden: CHAT_UX.suggestionMotion.item.initial,
  show: {
    ...CHAT_UX.suggestionMotion.item.animate,
    transition: CHAT_UX.suggestionMotion.item.transition,
  },
};

const SuggestionListMotion: FC<{ motionKey: string; children: ReactNode }> = ({ motionKey, children }) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      key={motionKey}
      initial={prefersReducedMotion ? false : 'hidden'}
      animate={prefersReducedMotion ? undefined : 'show'}
      variants={prefersReducedMotion ? undefined : suggestionListMotion}
      className="flex flex-col items-start gap-1.5 md:gap-2"
    >
      {children}
    </motion.div>
  );
};

type SuggestionItemMotionProps = HTMLMotionProps<'button'> & {
  children: ReactNode;
};

const SuggestionItemMotion: FC<SuggestionItemMotionProps> = ({ children, className, ...props }) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.button
      variants={prefersReducedMotion ? undefined : suggestionItemMotion}
      whileHover={prefersReducedMotion ? undefined : { x: CHAT_UX.suggestionMotion.item.hoverShiftX }}
      whileFocus={prefersReducedMotion ? undefined : { x: CHAT_UX.suggestionMotion.item.hoverShiftX }}
      transition={{
        duration: CHAT_UX.suggestionMotion.item.hoverDuration,
        ease: CHAT_UX.suggestionMotion.item.transition.ease,
      }}
      type="button"
      className={className}
      {...props}
    >
      {children}
    </motion.button>
  );
};

const AnimatedUserMessageBubble: FC = () => {
  const messageIndex = useMessage((state) => state.index);
  const messageCount = useThread((state) => state.messages.length);
  const isThreadRunning = useThread((state) => state.isRunning);

  const isNew = isThreadRunning && messageIndex >= Math.max(0, messageCount - 2);

  return (
    <AnimatedMount direction="up" isNew={isNew}>
      <UserMessageBubble />
    </AnimatedMount>
  );
};

const AnimatedAssistantMessageBubble: FC = () => {
  const messageIndex = useMessage((state) => state.index);
  const messageCount = useThread((state) => state.messages.length);
  const isThreadRunning = useThread((state) => state.isRunning);

  const isNew = isThreadRunning && messageIndex === messageCount - 1;

  return (
    <AnimatedMount direction="up" isNew={isNew}>
      <AssistantMessageBubble />
    </AnimatedMount>
  );
};

/* ------------------------------------------------------------------ */
/*  主 Thread 组件                                                      */
/* ------------------------------------------------------------------ */
interface ChatThreadProps {
  suggestedQuestions?: string[];
}

const MESSAGE_COMPONENTS = {
  UserMessage: AnimatedUserMessageBubble,
  AssistantMessage: AnimatedAssistantMessageBubble,
} as const;

export function ChatThread({ suggestedQuestions = [] }: ChatThreadProps) {
  const threadId = useThread((state) => state.threadId);
  const visibleSuggestedQuestions = suggestedQuestions.slice(0, CHAT_UX.runtime.maxSuggestedQuestions);

  return (
    <ThreadPrimitive.Root className="flex h-full min-h-0 min-w-0 flex-1 flex-col self-stretch">
      {/* 可滚动区域 — 库自动管理 autoScroll / scrollToBottom */}
      <ThreadPrimitive.Viewport className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden scroll-smooth bg-[var(--bg)] pb-3 md:pb-4" style={{ scrollbarGutter: 'stable' }}>
        {/* 1. 欢迎界面 — 仅当消息为空时显示（无论对话是否存在） */}
        <AuiIf condition={(s) => s.thread.isEmpty}>
          <motion.div
            initial={CHAT_UX.threadMotion.welcome.initial}
            animate={CHAT_UX.threadMotion.welcome.animate}
            exit={CHAT_UX.threadMotion.welcome.exit}
            transition={CHAT_UX.threadMotion.welcome.transition}
            className="flex-1 flex flex-col"
          >
            <WelcomeScreen suggestedQuestions={visibleSuggestedQuestions} />
          </motion.div>
        </AuiIf>

        {/* 2. 加载状态已由欢迎界面替代 — 不再需要单独的加载指示 */}

        {/* 3. 消息列表 — 当有消息时平滑淡入显示 */}
        <AuiIf condition={(s) => !s.thread.isEmpty}>
          {/* key 强制在切换会话时卸载旧消息树，避免 assistant-ui 内部索引越界 */}
          <motion.div
            key={threadId ?? 'empty'}
            initial={CHAT_UX.threadMotion.messages.initial}
            animate={CHAT_UX.threadMotion.messages.animate}
            transition={CHAT_UX.threadMotion.messages.transition}
            className="mx-auto w-full max-w-[min(720px,var(--chat-input-max-width))] px-4 md:px-8"
          >
            <div>
              <div className="mx-auto w-full max-w-[min(720px,var(--chat-input-max-width))]">
                <div className="h-28 md:h-32" aria-hidden="true" />
                <ThreadPrimitive.Messages components={MESSAGE_COMPONENTS} />
              </div>

              {suggestedQuestions.length > 0 && (
                <AuiIf condition={(s) => !s.thread.isRunning}>
                  <div className="w-full mt-3 md:mt-0">
                    <div className="mx-auto w-full max-w-[90%] md:max-w-[82%] px-1 md:px-2">
                      <SuggestionListMotion motionKey={visibleSuggestedQuestions.join('|')}>
                        {visibleSuggestedQuestions.map((question, index) => (
                          <ThreadPrimitive.Suggestion
                            key={`${question}-${index}`}
                            prompt={question}
                            autoSend
                            asChild
                          >
                            <SuggestionItemMotion
                              className="group chat-message-text inline-flex items-start gap-3 w-auto max-w-[94%] md:max-w-[82%] px-0 py-0 text-left whitespace-normal text-muted-foreground hover:text-foreground transition-colors outline-none focus-visible:text-foreground focus-visible:underline focus-visible:underline-offset-4"
                            >
                              <span className="pt-[1px] text-muted-foreground transition-colors group-hover:text-foreground group-focus-visible:text-foreground">-</span>
                              <span>{question}</span>
                            </SuggestionItemMotion>
                          </ThreadPrimitive.Suggestion>
                        ))}
                      </SuggestionListMotion>
                    </div>
                  </div>
                </AuiIf>
              )}
            </div>
          </motion.div>
        </AuiIf>

      </ThreadPrimitive.Viewport>

      <ThreadPrimitive.ViewportFooter className="mx-auto flex w-full max-w-[min(720px,var(--chat-input-max-width))] shrink-0 flex-col items-center px-4 pb-12 md:px-8">
        <div className="relative flex w-full flex-col items-center">
          {/* 滚动到底部 — 库自动在非底部时显示 */}
          <ThreadPrimitive.ScrollToBottom asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className={cn(
                'absolute -top-14 right-0 h-10 w-10 rounded-[var(--radius-pill)] border-border/70 bg-card/80 text-foreground shadow-[var(--shadow-card)] disabled:invisible md:right-0',
                MOTION_FOUNDATION.css.hover.floatingButton.className,
                MOTION_FOUNDATION.css.hover.floatingButton.hover,
                MOTION_FOUNDATION.css.hover.floatingButton.active,
              )}
            >
              <ArrowDown className="w-4 h-4" />
            </Button>
          </ThreadPrimitive.ScrollToBottom>

          <GrokComposer />
        </div>
      </ThreadPrimitive.ViewportFooter>
    </ThreadPrimitive.Root>
  );
}

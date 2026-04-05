/**
 * 自定义 assistant-ui Thread 组件
 *
 * 完全基于 assistant-ui 原语 (primitives) 构建。
 */

import { type FC, type ReactNode } from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion';
import {
  ThreadPrimitive,
  ComposerPrimitive,
  AuiIf,
} from '@assistant-ui/react';
import { ActionCard } from '@/components/common/ActionCard';
import { AssistantMessageBubble, UserMessageBubble } from '@/components/chat/MessageBubble';
import { CHAT_UX } from '@/lib/chat-ux-config';
import {
  ArrowDown,
  Send,
  Square,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  可复用：建议文本柔和入场动画                                         */
/* ------------------------------------------------------------------ */
const suggestionListMotion = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: CHAT_UX.suggestionMotion.list.staggerChildren,
      delayChildren: CHAT_UX.suggestionMotion.list.delayChildren,
    },
  },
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
      transition={{ duration: CHAT_UX.suggestionMotion.item.hoverDuration, ease: 'easeOut' }}
      type="button"
      className={className}
      {...props}
    >
      {children}
    </motion.button>
  );
};

/* ------------------------------------------------------------------ */
/*  Composer（输入框）— 使用库原生 focus / autosize / Enter 提交          */
/* ------------------------------------------------------------------ */
const Composer: FC = () => (
  <ComposerPrimitive.Root className="mx-auto flex w-full max-w-2xl flex-col rounded-[24px] border border-border/70 bg-card/75 px-4 py-2 pr-2 shadow-lg backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-250 hover:bg-card/85 hover:shadow-xl has-[textarea:focus-visible]:border-primary/55 has-[textarea:focus-visible]:bg-card/90 has-[textarea:focus-visible]:shadow-[0_0_0_3px_hsl(var(--ring)/0.22)] has-[textarea:focus-visible]:hover:border-primary/55 dark:bg-card/70 dark:hover:bg-card/82">
    <div className="flex items-center gap-2">
      <ComposerPrimitive.Input
        autoFocus
        placeholder="输入您的消息..."
        rows={1}
        className="min-h-[44px] max-h-[160px] flex-1 resize-none bg-transparent py-3 text-foreground text-sm outline-none placeholder:text-muted-foreground/60"
      />
      <div className="pr-1">
        <AuiIf condition={(s) => s.thread.isRunning}>
          <ComposerPrimitive.Cancel asChild>
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-full text-foreground/45 transition-[background-color,color] duration-150 hover:bg-accent/65 hover:text-foreground"
              title="停止生成"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          </ComposerPrimitive.Cancel>
        </AuiIf>
        <AuiIf condition={(s) => !s.thread.isRunning}>
          <ComposerPrimitive.Send asChild>
            <button
              type="submit"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/20 transition-[background-color,transform,box-shadow,color] duration-150 hover:scale-105 hover:bg-primary/90 active:scale-95 disabled:cursor-not-allowed disabled:bg-muted/60 disabled:text-muted-foreground/45 disabled:shadow-none"
            >
              <Send className="w-4 h-4 ml-0.5" />
            </button>
          </ComposerPrimitive.Send>
        </AuiIf>
      </div>
    </div>
  </ComposerPrimitive.Root>
);

/* ------------------------------------------------------------------ */
/*  快捷提问 + 欢迎页                                                   */
/* ------------------------------------------------------------------ */
const QUICK_PROMPTS = [
  { icon: '💭', label: '缓解焦虑', text: '我最近感到有些焦虑，该怎么缓解？' },
  { icon: '😴', label: '改善睡眠', text: '如何改善睡眠质量？' },
  { icon: '💪', label: '调节压力', text: '工作压力很大，如何调节情绪？' },
  { icon: '🌱', label: '积极心态', text: '如何培养积极的心态？' },
];

const WelcomeScreen: FC = () => (
  <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center px-6 py-8">
    {/* 1. 增加顶部弹性空间，实现整体内容的下移 */}
    <div className="flex-[5]" />

    {/* 2. 标题区 — 增加底部间距，让卡片更靠近中央 */}
    <div className="text-center flex-shrink-0 mb-10 animate-fade-in">
      <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-foreground via-foreground/90 to-foreground/80 mb-3 tracking-tight leading-tight">
        你好，我是心理健康助手
      </h1>
      <p className="text-foreground/50 text-[15.5px] leading-relaxed max-w-md mx-auto">
        <span className="block">在这里，我们一起探索情绪，缓解压力，改善睡眠。</span>
        <span className="block mt-1">你不需要独自面对，我会陪你一步步走。</span>
      </p>
    </div>

    {/* 3. 快捷提问区域 — 调整间距，使其大致处于界面垂直平衡点 */}
    <div className="flex gap-4 w-full justify-center flex-shrink-0 mb-8">
      {QUICK_PROMPTS.map((prompt, index) => (
        <ThreadPrimitive.Suggestion
          key={index}
          prompt={prompt.text}
          autoSend
          asChild
        >
          <ActionCard
            icon={prompt.icon}
            label={prompt.label}
            animationDelay={index * 100 + 400} // 400ms 是标题动画后的基础偏置，100ms 是卡片间的间隔
            className="animate-fade-in"
          />
        </ThreadPrimitive.Suggestion>
      ))}
    </div>

    {/* 4. 底部弹性空间 — 辅助定位，并为输入框留出呼吸感 */}
    <div className="flex-1" />
  </div>
);

/* ------------------------------------------------------------------ */
/*  主 Thread 组件                                                      */
/* ------------------------------------------------------------------ */
interface ChatThreadProps {
  suggestedQuestions?: string[];
}

export function ChatThread({ suggestedQuestions = [] }: ChatThreadProps) {
  const visibleSuggestedQuestions = suggestedQuestions.slice(0, CHAT_UX.runtime.maxSuggestedQuestions);

  return (
    <ThreadPrimitive.Root className="flex h-full flex-col">
      {/* 可滚动区域 — 库自动管理 autoScroll / scrollToBottom */}
      <ThreadPrimitive.Viewport className="flex flex-1 flex-col overflow-y-scroll overflow-x-hidden scroll-smooth">
        {/* 1. 欢迎界面 — 仅当消息为空时显示（无论对话是否存在） */}
        <AuiIf condition={(s) => s.thread.isEmpty}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 flex flex-col"
          >
            <WelcomeScreen />
          </motion.div>
        </AuiIf>

        {/* 2. 加载状态已由欢迎界面替代 — 不再需要单独的加载指示 */}

        {/* 3. 消息列表 — 当有消息时平滑淡入显示 */}
        <AuiIf condition={(s) => !s.thread.isEmpty}>
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="max-w-[1040px] mx-auto w-full px-6 md:px-8 py-8"
          >
            <div>
              <ThreadPrimitive.Messages
                components={{ UserMessage: UserMessageBubble, AssistantMessage: AssistantMessageBubble }}
              />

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
                              className="group inline-flex items-start gap-3 w-auto max-w-[94%] md:max-w-[82%] px-0 py-0 text-sm md:text-base font-light tracking-wide text-left leading-relaxed whitespace-normal text-foreground/62 hover:text-foreground/80 transition-colors outline-none focus-visible:text-foreground/88 focus-visible:underline focus-visible:underline-offset-4"
                            >
                              <span className="pt-[1px] text-foreground/45 transition-colors group-hover:text-foreground/58 group-focus-visible:text-foreground/68">-</span>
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

        {/* grow 占位 — 为非空对话提供底部间距弹性 */}
        <AuiIf condition={(s) => !s.thread.isEmpty}>
          <div className="min-h-8 grow" />
        </AuiIf>

        <ThreadPrimitive.ViewportFooter className="sticky bottom-0 mx-auto mt-auto flex w-full max-w-[1040px] flex-col items-center gap-4 pb-6 px-4 md:px-8">
          {/* 滚动到底部 — 库自动在非底部时显示 */}
          <ThreadPrimitive.ScrollToBottom asChild>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border/70 bg-card/80 text-foreground shadow-lg transition-[background-color,transform,box-shadow] duration-150 hover:scale-110 hover:bg-card/95 active:scale-95 disabled:invisible dark:bg-card/72 dark:hover:bg-card/88"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
          </ThreadPrimitive.ScrollToBottom>

          <Composer />
        </ThreadPrimitive.ViewportFooter>
      </ThreadPrimitive.Viewport>
    </ThreadPrimitive.Root>
  );
}

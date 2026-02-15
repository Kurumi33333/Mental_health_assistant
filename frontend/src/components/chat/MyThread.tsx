/**
 * 自定义 assistant-ui Thread 组件
 *
 * 完全基于 assistant-ui 原语 (primitives) 构建：
 *  - ThreadPrimitive.Viewport 管理自动滚动
 *  - ThreadPrimitive.ViewportFooter 管理输入框锚定 & 高度计算
 *  - ComposerPrimitive.Input 管理自动高度 / Enter 提交 / Esc 取消
 *  - ActionBarPrimitive.Copy 管理复制
 *  - ThreadPrimitive.ScrollToBottom 管理回到底部按钮
 *  - ThreadPrimitive.Suggestion 管理快捷提问
 *
 * 零手写状态逻辑。
 */

import type { FC } from 'react';
import { motion } from 'framer-motion';
import {
  ThreadPrimitive,
  ComposerPrimitive,
  MessagePrimitive,
  ActionBarPrimitive,
  AuiIf,
} from '@assistant-ui/react';
import { MarkdownRenderer } from '@/components/chat/MarkdownRenderer';
import { ArrowDown, Send, Square, Copy, Loader2 } from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  用户消息                                                            */
/* ------------------------------------------------------------------ */
const UserMessage: FC = () => (
  <MessagePrimitive.Root className="py-1">
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="flex justify-end"
    >
      <div className="message-bubble-user">
        <div className="text-foreground/90 chat-message-text">
          <MessagePrimitive.Content />
        </div>
      </div>
    </motion.div>
  </MessagePrimitive.Root>
);

/* ------------------------------------------------------------------ */
/*  思考中指示器 — 通过 MessagePrimitive.Content 的 Empty 插槽自动渲染     */
/* ------------------------------------------------------------------ */
const ThinkingIndicator: FC<{ status: { type: string } }> = ({ status }) => {
  if (status.type !== 'running') return null;
  return (
    <div className="flex items-center gap-2.5 py-2 px-1">
      <Loader2 className="w-4 h-4 animate-spin text-primary/70" />
      <span className="text-sm text-foreground/45 animate-pulse">思考中...</span>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  助手消息                                                            */
/* ------------------------------------------------------------------ */
const AssistantMessage: FC = () => (
  <MessagePrimitive.Root className="py-1 group relative">
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="flex justify-center"
    >
      <div className="w-full max-w-[80%] relative">
        <MessagePrimitive.Content
          components={{
            Text: AssistantMessageText,
            Empty: ThinkingIndicator,
          }}
        />
      </div>
    </motion.div>

    {/* 操作栏 — 库管理复制状态，无需手写 */}
    <ActionBarPrimitive.Root className="absolute -top-1 right-[calc(10%-2.25rem)] opacity-0 group-hover:opacity-100 transition-all duration-200 group-hover:translate-x-0 translate-x-2">
      <ActionBarPrimitive.Copy asChild>
        <button
          className="btn-ghost-icon"
          title="复制消息"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
      </ActionBarPrimitive.Copy>
    </ActionBarPrimitive.Root>
  </MessagePrimitive.Root>
);

/** 助手消息文本 — 复用项目已有的 MarkdownRenderer */
const AssistantMessageText: FC<{ text: string }> = ({ text }) => (
  <MarkdownRenderer
    content={text}
    className="text-foreground/88 chat-markdown text-left"
  />
);

/* ------------------------------------------------------------------ */
/*  Composer（输入框）— 使用库原生 focus / autosize / Enter 提交          */
/* ------------------------------------------------------------------ */
const Composer: FC = () => (
  <ComposerPrimitive.Root className="mx-auto flex w-full max-w-2xl flex-col rounded-[24px] border border-black/[0.08] dark:border-white/10 bg-white/80 dark:bg-[#0c0e12]/90 backdrop-blur-md px-4 pr-2 py-2 shadow-lg transition-shadow duration-200 has-[textarea:focus-visible]:border-primary/40 has-[textarea:focus-visible]:shadow-[0_0_0_1px_hsl(var(--primary-hue)_45%_45%/0.20)] hover:border-black/[0.12] dark:hover:border-white/15">
    <div className="flex items-end gap-2">
      <ComposerPrimitive.Input
        autoFocus
        placeholder="输入您的消息..."
        rows={1}
        className="min-h-[44px] max-h-[160px] flex-1 resize-none bg-transparent py-3 text-foreground text-sm outline-none placeholder:text-muted-foreground/60"
      />
      <div className="pb-2 pr-1">
        <AuiIf condition={(s) => s.thread.isRunning}>
          <ComposerPrimitive.Cancel asChild>
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-full text-foreground/45 transition-all duration-200 hover:bg-black/[0.06] dark:hover:bg-white/[0.06] hover:text-foreground"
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
              className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground transition-all duration-200 hover:bg-primary/90 hover:scale-105 active:scale-95 shadow-lg shadow-primary/20 disabled:bg-black/[0.04] dark:disabled:bg-white/5 disabled:text-black/25 dark:disabled:text-white/25 disabled:cursor-not-allowed disabled:shadow-none"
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
  <div className="mx-auto my-auto flex w-full max-w-2xl grow flex-col items-center justify-center px-6 py-16">
    {/* 标题区 */}
    <h1 className="text-[28px] font-semibold text-foreground/90 mb-1.5 tracking-tight animate-fade-in">
      你好，我是心理健康助手
    </h1>
    <p className="text-foreground/40 text-[15px] mb-10 animate-fade-in-delay text-center leading-relaxed">
      我可以帮助你了解情绪、缓解压力、改善睡眠
    </p>

    {/* 快捷提问 — 2×2 网格，卡片风格 */}
    <div className="grid grid-cols-2 gap-3 w-full">
      {QUICK_PROMPTS.map((prompt, index) => (
        <ThreadPrimitive.Suggestion
          key={index}
          prompt={prompt.text}
          autoSend
          asChild
        >
          <button
            className="flex flex-col items-start gap-2 px-4 py-3.5 text-left bg-white/50 dark:bg-white/[0.04] hover:bg-white/70 dark:hover:bg-white/[0.07] active:bg-white/80 dark:active:bg-white/[0.10] border border-black/[0.06] dark:border-white/[0.08] hover:border-black/[0.10] dark:hover:border-white/[0.12] rounded-2xl transition-all duration-200 group hover:scale-[1.02] active:scale-[0.98] backdrop-blur-sm"
            style={{ animationDelay: `${index * 80}ms` }}
          >
            <div className="flex items-center gap-2">
              <span className="text-base group-hover:scale-110 transition-transform duration-200">
                {prompt.icon}
              </span>
              <span className="text-[13px] font-medium text-foreground/75 group-hover:text-foreground/90 transition-colors duration-200">
                {prompt.label}
              </span>
            </div>
            <span className="text-[12.5px] text-foreground/35 group-hover:text-foreground/55 leading-relaxed transition-colors duration-200">
              {prompt.text}
            </span>
          </button>
        </ThreadPrimitive.Suggestion>
      ))}
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/*  主 Thread 组件                                                      */
/* ------------------------------------------------------------------ */
export function MyThread({ isNewConversation }: { isNewConversation?: boolean }) {
  return (
    <ThreadPrimitive.Root className="flex h-full flex-col">
      {/* 可滚动区域 — 库自动管理 autoScroll / scrollToBottom */}
      <ThreadPrimitive.Viewport className="flex flex-1 flex-col overflow-y-auto scroll-smooth scrollbar-hide">
        {/* 空状态欢迎页 — 仅在全新会话时显示 */}
        <AuiIf condition={(s) => s.thread.isEmpty && !!isNewConversation}>
          <WelcomeScreen />
        </AuiIf>

        {/* 加载状态 — 如果是已有会话但消息还没刷出来，显示加载指示器 */}
        <AuiIf condition={(s) => s.thread.isEmpty && !isNewConversation}>
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary/10" />
          </div>
        </AuiIf>

        {/* 消息列表 - 优化间距符合 4px 倍数规范 */}
        <div className="max-w-[1040px] mx-auto w-full px-6 md:px-8 py-8">
          <div className="space-y-6">
            <ThreadPrimitive.Messages
              components={{ UserMessage, AssistantMessage }}
            />
          </div>
        </div>

        {/* grow 占位 + 底部固定 Composer — 全部在 Viewport 内部 */}
        <div className="min-h-8 grow" />

        <ThreadPrimitive.ViewportFooter className="sticky bottom-0 mx-auto mt-auto flex w-full max-w-[1040px] flex-col items-center gap-4 pb-6 px-4 md:px-8">
          {/* 滚动到底部 — 库自动在非底部时显示 */}
          <ThreadPrimitive.ScrollToBottom asChild>
            <button
              type="button"
              className="h-10 w-10 rounded-full bg-white/70 dark:bg-white/10 border border-black/[0.08] dark:border-white/15 text-foreground flex items-center justify-center hover:bg-white/90 dark:hover:bg-white/15 hover:scale-110 active:scale-95 transition-all duration-200 shadow-lg disabled:invisible"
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

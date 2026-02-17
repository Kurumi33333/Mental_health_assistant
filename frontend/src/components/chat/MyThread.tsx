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
import { ActionCard } from '@/components/common/ActionCard';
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
  <ComposerPrimitive.Root className="mx-auto flex w-full max-w-2xl flex-col rounded-[24px] border border-black/[0.08] dark:border-white/10 bg-white/80 dark:bg-[#0c0e12]/90 backdrop-blur-md px-4 pr-2 py-2 transition-all duration-300 ease-out shadow-lg hover:shadow-xl has-[textarea:focus-visible]:border-primary/50 has-[textarea:focus-visible]:bg-white/90 dark:has-[textarea:focus-visible]:bg-[#0c0e12] has-[textarea:focus-visible]:shadow-[0_0_0_3px_hsl(var(--primary-hue)_45%_45%/0.12)] has-[textarea:focus-visible]:hover:border-primary/50 hover:bg-white/85 dark:hover:bg-[#0f1218]">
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
  <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center px-6 py-8">
    {/* 1. 增加顶部弹性空间，实现整体内容的下移 */}
    <div className="flex-[5]" />

    {/* 2. 标题区 — 增加底部间距，让卡片更靠近中央 */}
    <div className="text-center flex-shrink-0 mb-10 animate-fade-in">
      <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-foreground via-foreground/90 to-foreground/80 mb-3 tracking-tight leading-tight">
        你好，我是心理健康助手
      </h1>
      <p className="text-foreground/50 text-[15.5px] leading-relaxed max-w-md mx-auto">
        在这里，我们一起探索情绪、缓解压力、改善睡眠，拥抱更美好的自己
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
export function MyThread() {
  return (
    <ThreadPrimitive.Root className="flex h-full flex-col">
      {/* 可滚动区域 — 库自动管理 autoScroll / scrollToBottom */}
      <ThreadPrimitive.Viewport className="flex flex-1 flex-col overflow-y-auto scroll-smooth scrollbar-hide">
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
            <div className="space-y-6">
              <ThreadPrimitive.Messages
                components={{ UserMessage, AssistantMessage }}
              />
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

/**
 * ChatPage — 聊天主页面
 *
 * 状态全部由 useChatState 管理（唯一状态源），
 * ConversationList 和 ChatRuntimeProvider 均为受控组件。
 */

import MainLayout from '@/components/layout/MainLayout';
import { LoadingState, PageEntrance } from '@/components/common';
import { useChatState } from '@/hooks';
import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import type { Conversation } from '@/types/chat';
import { ChatRuntimeProvider } from '@/components/chat/ChatRuntimeProvider';

const CHAT_PAGE_DEBUG = import.meta.env.DEV;

class ChatThreadErrorBoundary extends Component<
  { children: ReactNode; resetKey: string },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.warn('[ChatThread] caught recoverable error:', error.message);
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-muted-foreground">
          <p className="text-token-body-sm">消息加载出错</p>
          <button
            type="button"
            className="text-token-meta rounded-[var(--radius-md)] border border-border/60 px-3 py-1.5 transition-colors hover:bg-[var(--bg-hover)]"
            onClick={() => this.setState({ hasError: false })}
          >
            重试
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const ConversationList = lazy(() => import('@/components/chat/ConversationList'));
const ChatThread = lazy(async () => {
  const mod = await import('@/components/chat/ChatThread');
  return { default: mod.ChatThread };
});

export default function ChatPage() {
  const chat = useChatState();
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [threadKey, setThreadKey] = useState<string>('new');

  useEffect(() => {
    if (!CHAT_PAGE_DEBUG) return;
    console.debug('[ChatPage] state', {
      threadKey,
      currentConversationId: chat.currentConversation?.id ?? null,
      conversationCount: chat.conversations.length,
      isLoadingConversations: chat.isLoadingConversations,
      suggestedQuestionsCount: suggestedQuestions.length,
    });
  }, [chat.conversations.length, chat.currentConversation?.id, chat.isLoadingConversations, suggestedQuestions.length, threadKey]);

  // 侧栏分两段加载：① chunk 未到（本处 Suspense 兜底）② 数据未到（ConversationList 内部）。
  // ② 段刻意不给形状占位（原骨架行高与真实会话卡对不上，数据到达时列表会「缩一下」），
  // 改由内容自己淡入。因此这里只负责 ① 段，用 inline 档位的 LoadingState。
  const sidebarFallback = <LoadingState fill="inline" />;

  // 主区 fallback 也走统一的 LoadingState，不再是一段没有指示器的裸文字。
  const threadFallback = <LoadingState text="正在加载聊天模块…" />;

  // 使用状态维护稳定 threadKey，避免在 render 期读写 ref 触发 lint。
  const handleSelectConversation = useCallback((conversation: Conversation | null) => {
    setThreadKey(conversation?.id != null ? String(conversation.id) : 'new');
    chat.setCurrentConversation(conversation);
  }, [chat]);

  const handleCreateConversation = useCallback(() => {
    setThreadKey('new');
    chat.handleCreateConversation();
  }, [chat]);

  return (
    <ChatRuntimeProvider
      currentConversation={chat.currentConversation}
      onConversationChange={chat.setCurrentConversation}
      conversations={chat.conversations}
      onUpdateConversationTitle={chat.handleUpdateConversationTitle}
      onRefreshConversations={chat.handleRefreshConversations}
      onPrependConversation={chat.handlePrependConversation}
      onSuggestedQuestionsChange={setSuggestedQuestions}
    >
      <MainLayout
        showSidebar={chat.isSidebarOpen}
        onToggleSidebar={chat.toggleSidebar}
        sidebar={
          <Suspense fallback={sidebarFallback}>
            <ConversationList
              conversations={chat.conversations}
              isLoading={chat.isLoadingConversations}
              currentConversation={chat.currentConversation}
              onSelectConversation={handleSelectConversation}
              onCreateConversation={handleCreateConversation}
              onDeleteConversation={chat.handleDeleteConversation}
              onRenameConversation={chat.handleRenameConversation}
              onPinConversation={chat.handlePinConversation}
            />
          </Suspense>
        }
      >
        {/* 入场动画只包聊天主区，不包侧栏（侧栏有自己的 transform 滑入）。
            className 必须原样保留 flex-1 / min-h-0 / relative：
            PageEntrance 渲染的是 w-full 容器 div，它就是 MainLayout 内容区
            （flex 列）的直接子元素，丢掉 flex-1 高度会塌。 */}
        <PageEntrance className="relative flex min-h-0 flex-1 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 rounded-none border-b md:h-32 bg-gradient-to-b from-background to-transparent"
            style={{
              maskImage: 'linear-gradient(to bottom, black 0%, black 42%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 42%, transparent 100%)',
            }}
          />

          <ChatThreadErrorBoundary resetKey={threadKey}>
            <Suspense fallback={threadFallback}>
              <ChatThread
                key={threadKey}
                suggestedQuestions={suggestedQuestions}
              />
            </Suspense>
          </ChatThreadErrorBoundary>
        </PageEntrance>
      </MainLayout>
    </ChatRuntimeProvider>
  );
}


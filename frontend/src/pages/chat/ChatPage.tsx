/**
 * ChatPage — 聊天主页面
 *
 * 状态全部由 useChatState 管理（唯一状态源），
 * ConversationList 和 ChatRuntimeProvider 均为受控组件。
 */

import MainLayout from '@/components/layout/MainLayout';
import { useChatState } from '@/hooks';
import { lazy, Suspense, useCallback, useState } from 'react';
import type { Conversation } from '@/services/api';

const ConversationList = lazy(() => import('@/components/chat/ConversationList'));
const ChatRuntimeProvider = lazy(async () => {
  const mod = await import('@/components/chat/ChatRuntimeProvider');
  return { default: mod.ChatRuntimeProvider };
});
const ChatThread = lazy(async () => {
  const mod = await import('@/components/chat/ChatThread');
  return { default: mod.ChatThread };
});

export default function ChatPage() {
  const chat = useChatState();
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [threadKey, setThreadKey] = useState<string>('new');

  const sidebarFallback = (
    <div className="h-full w-full bg-muted/35 transition-opacity motion-duration-normal motion-ease-out opacity-100" />
  );

  const threadFallback = (
    <div className="text-token-body h-full w-full flex items-center justify-center text-muted-foreground">
      正在加载聊天模块...
    </div>
  );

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
    <Suspense fallback={threadFallback}>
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
          <div className="relative flex min-h-0 flex-1 overflow-hidden">
            <div
              aria-hidden="true"
              className="glass-surface glass-surface-subtle pointer-events-none absolute inset-x-0 top-0 z-10 h-28 rounded-none border-x-0 border-t-0 border-b-0 md:h-32"
              style={{
                maskImage: 'linear-gradient(to bottom, black 0%, black 42%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 42%, transparent 100%)',
              }}
            />

            <ChatThread
              key={threadKey}
              suggestedQuestions={suggestedQuestions}
            />
          </div>
        </MainLayout>
      </ChatRuntimeProvider>
    </Suspense>
  );
}


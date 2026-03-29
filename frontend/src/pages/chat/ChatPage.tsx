/**
 * ChatPage — 聊天主页面
 *
 * 状态全部由 useChatState 管理（唯一状态源），
 * ConversationList 和 ChatRuntimeProvider 均为受控组件。
 */

import MainLayout from '@/components/layout/MainLayout';
import { useChatState } from '@/hooks';
import { lazy, Suspense, useRef, useState } from 'react';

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

  const sidebarFallback = (
    <div className="h-full w-full animate-pulse bg-black/[0.02] dark:bg-white/[0.02]" />
  );

  const threadFallback = (
    <div className="h-full w-full flex items-center justify-center text-sm text-foreground/50">
      正在加载聊天模块...
    </div>
  );

  // ★ 使用稳定的 threadKey：从欢迎页发消息创建会话后不再变化，
  //    避免 key 从 'new' → id 时组件整个重建导致闪烁。
  const threadKeyRef = useRef<string>('new');
  const convId = chat.currentConversation?.id;
  if (convId != null) {
    threadKeyRef.current = String(convId);
  } else {
    // 只有用户主动点"新建聊天"时才重置为 'new'
    threadKeyRef.current = 'new';
  }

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
                onSelectConversation={chat.setCurrentConversation}
                onCreateConversation={chat.handleCreateConversation}
                onDeleteConversation={chat.handleDeleteConversation}
                onRenameConversation={chat.handleRenameConversation}
                onPinConversation={chat.handlePinConversation}
              />
            </Suspense>
          }
        >
          <ChatThread
            key={threadKeyRef.current}
            suggestedQuestions={suggestedQuestions}
          />
        </MainLayout>
      </ChatRuntimeProvider>
    </Suspense>
  );
}

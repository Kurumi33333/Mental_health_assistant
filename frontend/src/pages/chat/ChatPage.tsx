/**
 * ChatPage — 重构后使用 assistant-ui + useChatState Hook
 * 
 * 原先需要管理多个独立的 useState 和 callback，
 * 现在使用 useChatState Hook 统一管理所有状态
 * 
 * 优化效果：3个 useState + 5个 callback → 1个 Hook
 */

import type { Conversation } from '@/services/api';
import MainLayout from '@/components/layout/MainLayout';
import ConversationList from '@/components/chat/ConversationList';
import { MyRuntimeProvider } from '@/components/chat/MyRuntimeProvider';
import { MyThread } from '@/components/chat/MyThread';
import { useChatState } from '@/hooks';

export default function ChatPage() {
  // 使用自定义Hook统一管理所有聊天状态
  const chat = useChatState();

  return (
    <MyRuntimeProvider
      currentConversation={chat.currentConversation}
      onConversationChange={chat.setCurrentConversation}
      conversations={chat.conversations}
      onUpdateConversationTitle={chat.handleUpdateConversationTitle}
      onRefreshConversations={chat.handleRefreshConversations}
      onDeleteConversation={chat.handleDeleteConversation}
    >
      <MainLayout
        showSidebar={chat.isSidebarOpen}
        onToggleSidebar={chat.toggleSidebar}
        sidebar={
          <ConversationList
            ref={chat.conversationListRef}
            currentConversation={chat.currentConversation}
            onSelectConversation={chat.setCurrentConversation}
            onConversationsChange={chat.setConversations}
            onDeleteConversation={chat.handleDeleteConversation}
            onCreateConversation={chat.handleCreateConversation}
          />
        }
      >
        <MyThread isNewConversation={!chat.currentConversation} />
      </MainLayout>
    </MyRuntimeProvider>
  );
}

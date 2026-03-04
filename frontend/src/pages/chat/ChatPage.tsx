/**
 * ChatPage — 聊天主页面
 *
 * 状态全部由 useChatState 管理（唯一状态源），
 * ConversationList 和 ChatRuntimeProvider 均为受控组件。
 */

import MainLayout from '@/components/layout/MainLayout';
import ConversationList from '@/components/chat/ConversationList';
import { ChatRuntimeProvider } from '@/components/chat/ChatRuntimeProvider';
import { ChatThread } from '@/components/chat/ChatThread';
import { useChatState } from '@/hooks';
import { useRef } from 'react';

export default function ChatPage() {
  const chat = useChatState();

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
    <ChatRuntimeProvider
      currentConversation={chat.currentConversation}
      onConversationChange={chat.setCurrentConversation}
      conversations={chat.conversations}
      onUpdateConversationTitle={chat.handleUpdateConversationTitle}
      onRefreshConversations={chat.handleRefreshConversations}
      onPrependConversation={chat.handlePrependConversation}
    >
      <MainLayout
        showSidebar={chat.isSidebarOpen}
        onToggleSidebar={chat.toggleSidebar}
        sidebar={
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
        }
      >
        <ChatThread key={threadKeyRef.current} />
      </MainLayout>
    </ChatRuntimeProvider>
  );
}

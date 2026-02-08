/**
 * ChatPage — 重构后使用 assistant-ui
 * 
 * 原先 549 行的手写消息管理、流式处理、滚动控制等全部
 * 委托给 MyRuntimeProvider + MyThread，页面只负责：
 *   - 会话列表侧边栏
 *   - 会话选择/删除/新建的状态协调
 */

import { useState, useRef, useCallback } from 'react';
import type { Conversation } from '@/services/api';
import type { ConversationsListRef } from '@/components/chat/ConversationList';
import MainLayout from '@/components/layout/MainLayout';
import ConversationList from '@/components/chat/ConversationList';
import { MyRuntimeProvider } from '@/components/chat/MyRuntimeProvider';
import { MyThread } from '@/components/chat/MyThread';

export default function ChatPage() {
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const conversationListRef = useRef<ConversationsListRef>(null);

  // 删除会话
  const handleDeleteConversation = useCallback((conversationId: number) => {
    setConversations((prev) => prev.filter((c) => c.id !== conversationId));
    if (currentConversation?.id === conversationId) {
      setCurrentConversation(null);
    }
  }, [currentConversation]);

  // 新建聊天
  const handleCreateConversation = useCallback(() => {
    setCurrentConversation(null);
  }, []);

  // 本地更新某个会话的标题（不触发网络请求）
  const handleUpdateConversationTitle = useCallback((conversationId: number, title: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, title } : c)),
    );
  }, []);

  // 刷新会话列表（仅新建会话后调用）
  const handleRefreshConversations = useCallback(() => {
    conversationListRef.current?.refresh();
  }, []);

  return (
    <MyRuntimeProvider
      currentConversation={currentConversation}
      onConversationChange={setCurrentConversation}
      conversations={conversations}
      onUpdateConversationTitle={handleUpdateConversationTitle}
      onRefreshConversations={handleRefreshConversations}
      onDeleteConversation={handleDeleteConversation}
    >
      <MainLayout
        showSidebar={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        sidebar={
          <ConversationList
            ref={conversationListRef}
            currentConversation={currentConversation}
            onSelectConversation={setCurrentConversation}
            onConversationsChange={setConversations}
            onDeleteConversation={handleDeleteConversation}
            onCreateConversation={handleCreateConversation}
          />
        }
      >
        <MyThread />
      </MainLayout>
    </MyRuntimeProvider>
  );
}

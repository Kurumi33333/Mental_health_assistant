/**
 * useChatState Hook
 * 
 * 统一管理聊天页面的状态和操作，包括：
 * - 当前会话管理
 * - 会话列表管理
 * - 侧边栏状态
 * - 会话操作（新建、删除、重命名）
 * 
 * 优化效果：3个 useState + 5个 callback → 1个 Hook
 */

import { useState, useRef, useCallback } from 'react';
import type { Conversation } from '@/services/api';
import type { ConversationsListRef } from '@/components/chat/ConversationList';

export interface UseChatStateResult {
  // 状态
  currentConversation: Conversation | null;
  conversations: Conversation[];
  isSidebarOpen: boolean;
  conversationListRef: React.RefObject<ConversationsListRef | null>;
  
  // 会话操作
  setCurrentConversation: (conversation: Conversation | null) => void;
  setConversations: React.Dispatch<React.SetStateAction<Conversation[]>>;
  handleSelectConversation: (conversation: Conversation) => void;
  handleCreateConversation: () => void;
  handleDeleteConversation: (conversationId: number) => void;
  handleUpdateConversationTitle: (conversationId: number, title: string) => void;
  handleRefreshConversations: () => void;
  
  // 侧边栏操作
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
}

/**
 * 聊天状态管理Hook
 * 
 * @example
 * const chat = useChatState();
 * 
 * // 创建新会话
 * chat.handleCreateConversation();
 * 
 * // 删除会话
 * chat.handleDeleteConversation(123);
 * 
 * // 切换侧边栏
 * chat.toggleSidebar();
 */
export function useChatState(): UseChatStateResult {
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const conversationListRef = useRef<ConversationsListRef>(null);

  // 选择会话
  const handleSelectConversation = useCallback((conversation: Conversation) => {
    setCurrentConversation(conversation);
  }, []);

  // 创建新会话
  const handleCreateConversation = useCallback(() => {
    setCurrentConversation(null);
  }, []);

  // 删除会话
  const handleDeleteConversation = useCallback((conversationId: number) => {
    setConversations((prev) => prev.filter((c) => c.id !== conversationId));
    
    // 如果删除的是当前会话，清空当前会话
    setCurrentConversation((current) => {
      if (current?.id === conversationId) {
        return null;
      }
      return current;
    });
  }, []);

  // 更新会话标题（本地更新，不触发网络请求）
  const handleUpdateConversationTitle = useCallback((conversationId: number, title: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, title } : c)),
    );
  }, []);

  // 刷新会话列表
  const handleRefreshConversations = useCallback(() => {
    conversationListRef.current?.refresh();
  }, []);

  // 切换侧边栏
  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen((prev) => !prev);
  }, []);

  // 设置侧边栏状态
  const setSidebarOpen = useCallback((open: boolean) => {
    setIsSidebarOpen(open);
  }, []);

  return {
    // 状态
    currentConversation,
    conversations,
    isSidebarOpen,
    conversationListRef,
    
    // 会话操作
    setCurrentConversation,
    setConversations,
    handleSelectConversation,
    handleCreateConversation,
    handleDeleteConversation,
    handleUpdateConversationTitle,
    handleRefreshConversations,
    
    // 侧边栏操作
    toggleSidebar,
    setSidebarOpen,
  };
}

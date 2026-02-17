/**
 * useChatState Hook
 * 
 * 聊天页面的唯一状态源（Single Source of Truth），管理：
 * - 当前会话 & 会话列表（含加载、新建、删除、重命名）
 * - 侧边栏开关
 * 
 * ConversationList / MyRuntimeProvider 均为受控组件，
 * 所有写操作最终汇聚到此 Hook。
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { api } from '@/services/api';
import type { Conversation } from '@/services/api';

export interface UseChatStateResult {
  // ---- 状态 ----
  currentConversation: Conversation | null;
  conversations: Conversation[];
  isLoadingConversations: boolean;
  isSidebarOpen: boolean;

  // ---- 会话操作 ----
  /** 设置当前选中的会话（可传 null 表示新建空白页） */
  setCurrentConversation: (conversation: Conversation | null) => void;
  /** 侧边栏点"新建聊天"：清空当前选中 */
  handleCreateConversation: () => void;
  /** 删除会话（乐观更新 + API） */
  handleDeleteConversation: (conversationId: number) => Promise<void>;
  /** 重命名会话（乐观更新 + API） */
  handleRenameConversation: (conversationId: number, newTitle: string) => Promise<void>;
  /** 仅本地更新标题（流式生成首次拿到标题时调用） */
  handleUpdateConversationTitle: (conversationId: number, title: string) => void;
  /** 刷新会话列表（从服务端重新拉取） */
  handleRefreshConversations: () => Promise<void>;
  /** 将一个新建的会话追加到列表头部（流式创建后调用） */
  handlePrependConversation: (conv: Conversation) => void;

  // ---- 侧边栏 ----
  toggleSidebar: () => void;
}

export function useChatState(): UseChatStateResult {
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoadingConversations, setIsLoadingConversations] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // 防止首次加载后的自动选择覆盖用户手动选择
  const hasInitializedRef = useRef(false);

  /* ---- 加载会话列表 ---- */
  const loadConversations = useCallback(async () => {
    setIsLoadingConversations(true);
    try {
      const data = await api.getConversations();
      setConversations(data);
      return data;
    } catch (error) {
      console.error('加载会话列表失败:', error);
      setConversations([]);
      return [] as Conversation[];
    } finally {
      setIsLoadingConversations(false);
    }
  }, []);

  // 初始加载
  useEffect(() => {
    loadConversations().then((data) => {
      // 首次加载完毕后，如果当前没有选中会话，自动选中第一个
      if (!hasInitializedRef.current && data.length > 0) {
        setCurrentConversation((cur) => cur ?? data[0]);
        hasInitializedRef.current = true;
      }
    });
  }, [loadConversations]);

  /* ---- 新建聊天：仅清空当前选中（懒创建，发消息时才真正创建） ---- */
  const handleCreateConversation = useCallback(() => {
    setCurrentConversation(null);
  }, []);

  /* ---- 删除会话 ---- */
  const handleDeleteConversation = useCallback(async (conversationId: number) => {
    // 立即保存当前列表作为备份，用于失败时回滚
    // 注意：由于 setConversations 是异步的，我们直接从当前的 state 闭包中获取
    // 但在极致并发情况下，用 ref 或之前的 state 更好。
    // 这里我们先移除它进行乐观更新。
    let previousList: Conversation[] = [];
    
    setConversations((prev) => {
      previousList = prev;
      return prev.filter((c) => c.id !== conversationId);
    });

    const previousCurrent = currentConversation;
    if (currentConversation?.id === conversationId) {
      setCurrentConversation(null);
    }

    try {
      await api.deleteConversation(conversationId);
    } catch (error) {
      console.error('删除会话失败:', error);
      // 删除失败 → 恢复本地列表和选中的会话
      setConversations(previousList);
      if (previousCurrent?.id === conversationId) {
        setCurrentConversation(previousCurrent);
      }
    }
  }, [currentConversation]);

  // 删除后自动选中下一个可用会话
  useEffect(() => {
    if (hasInitializedRef.current && currentConversation === null && conversations.length > 0) {
      setCurrentConversation(conversations[0]);
    }
  }, [currentConversation, conversations]);

  /* ---- 重命名会话（乐观 + API） ---- */
  const handleRenameConversation = useCallback(async (conversationId: number, newTitle: string) => {
    // 乐观更新
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, title: newTitle } : c)),
    );
    setCurrentConversation((cur) =>
      cur?.id === conversationId ? { ...cur, title: newTitle } : cur,
    );
    try {
      await api.updateConversation(conversationId, newTitle);
    } catch (error) {
      console.error('重命名会话失败:', error);
      await loadConversations();
    }
  }, [loadConversations]);

  /* ---- 仅本地更新标题（流式拿到标题时） ---- */
  const handleUpdateConversationTitle = useCallback((conversationId: number, title: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, title } : c)),
    );
    setCurrentConversation((cur) =>
      cur?.id === conversationId ? { ...cur, title } : cur,
    );
  }, []);

  /* ---- 刷新 ---- */
  const handleRefreshConversations = useCallback(async () => {
    await loadConversations();
  }, [loadConversations]);

  /* ---- 追加新创建的会话到列表头部 ---- */
  const handlePrependConversation = useCallback((conv: Conversation) => {
    setConversations((prev) => {
      if (prev.some((c) => c.id === conv.id)) return prev;
      return [conv, ...prev];
    });
  }, []);

  /* ---- 侧边栏 ---- */
  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen((prev) => !prev);
  }, []);

  return {
    currentConversation,
    conversations,
    isLoadingConversations,
    isSidebarOpen,
    setCurrentConversation,
    handleCreateConversation,
    handleDeleteConversation,
    handleRenameConversation,
    handleUpdateConversationTitle,
    handleRefreshConversations,
    handlePrependConversation,
    toggleSidebar,
  };
}

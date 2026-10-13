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
import type { Conversation } from '@/types/chat';

const CHAT_STATE_DEBUG = import.meta.env.DEV;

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
  /** 置顶会话（移到列表头部，仅本地操作） */
  handlePinConversation: (conversationId: number) => void;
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
  const [currentConversation, setCurrentConversationState] = useState<Conversation | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoadingConversations, setIsLoadingConversations] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // 防止首次加载后的自动选择覆盖用户手动选择
  const hasInitializedRef = useRef(false);
  // 用户主动点「新建聊天」时设为 true，阻止删除后的自动选中逻辑介入
  const intentNewConversationRef = useRef(false);

  /* ---- 加载会话列表 ---- */
  const loadConversations = useCallback(async () => {
    if (CHAT_STATE_DEBUG) {
      console.debug('[useChatState] loadConversations start');
    }
    setIsLoadingConversations(true);
    try {
      const data = await api.getConversations();
      if (CHAT_STATE_DEBUG) {
        console.debug('[useChatState] loadConversations success', {
          count: data.length,
          ids: data.map((item) => item.id),
        });
      }
      setConversations(data);
      return data;
    } catch (error) {
      console.error('加载会话列表失败:', error);
      if (CHAT_STATE_DEBUG) {
        console.debug('[useChatState] loadConversations failed', {
          error: error instanceof Error ? error.message : String(error),
        });
      }
      setConversations([]);
      return [] as Conversation[];
    } finally {
      if (CHAT_STATE_DEBUG) {
        console.debug('[useChatState] loadConversations finalize');
      }
      setIsLoadingConversations(false);
    }
  }, []);

  // 初始加载
  useEffect(() => {
    loadConversations().then((data) => {
      // 首次加载完毕后，如果当前没有选中会话，自动选中第一个
      if (!hasInitializedRef.current && data.length > 0) {
        setCurrentConversationState((cur) => cur ?? data[0]);
        hasInitializedRef.current = true;
      }
    });
  }, [loadConversations]);

  /**
   * 对外暴露的会话切换入口。
   *
   * 关键约束：外部传入 null 必须被视为「用户主动进入新建空白会话」，
   * 否则下面的“当前为空时自动选择第一条旧会话”逻辑会在同一轮渲染后
   * 把用户刚打开的新建页又切回旧会话，导致新消息串到旧对话。
   */
  const setCurrentConversation = useCallback((conversation: Conversation | null) => {
    if (CHAT_STATE_DEBUG) {
      console.debug('[useChatState] setCurrentConversation', {
        nextId: conversation?.id ?? null,
        nextTitle: conversation?.title ?? null,
      });
    }
    intentNewConversationRef.current = conversation === null;
    setCurrentConversationState(conversation);
  }, []);

  /* ---- 新建聊天：仅清空当前选中（懒创建，发消息时才真正创建） ---- */
  const handleCreateConversation = useCallback(() => {
    if (CHAT_STATE_DEBUG) {
      console.debug('[useChatState] handleCreateConversation');
    }
    // 标记为主动新建，阻止「删除后自动选中」逻辑介入
    intentNewConversationRef.current = true;
    setCurrentConversationState(null);
  }, []);

  useEffect(() => {
    if (!CHAT_STATE_DEBUG) return;
    console.debug('[useChatState] state', {
      currentConversationId: currentConversation?.id ?? null,
      conversationCount: conversations.length,
      isLoadingConversations,
      hasInitialized: hasInitializedRef.current,
    });
  }, [currentConversation?.id, conversations.length, isLoadingConversations]);

  /* ---- 删除会话 ---- */
  // 使用 Set 做幂等保护：防止同一 ID 的删除请求在 StrictMode 或并发场景下被重复提交
  const deletingIdsRef = useRef<Set<number>>(new Set());

  // 同步持有最新会话列表，供 handleDeleteConversation 读取。
  // 用 ref 而不是把 conversations 放进依赖数组，避免每次列表变动都重建回调。
  const conversationsRef = useRef<Conversation[]>(conversations);
  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  const handleDeleteConversation = useCallback(async (conversationId: number) => {
    // 幂等保护：已在处理中则直接跳过
    if (deletingIdsRef.current.has(conversationId)) return;
    deletingIdsRef.current.add(conversationId);

    // 记录被删会话及其位置，供失败时「原位插回」。
    // 注意：不要保存整份旧快照再整体覆盖——删除请求进行期间用户可能新建/重命名/
    // 置顶了其它会话，用旧快照覆盖会把这些改动一并抹掉（丢失更新）。
    const snapshot = conversationsRef.current;
    const removedIndex = snapshot.findIndex((c) => c.id === conversationId);
    const removedConversation = removedIndex === -1 ? undefined : snapshot[removedIndex];

    // 乐观更新：立即从列表移除
    setConversations((prev) => prev.filter((c) => c.id !== conversationId));

    const previousCurrent = currentConversation;
    if (currentConversation?.id === conversationId) {
      setCurrentConversationState(null);
    }

    try {
      await api.deleteConversation(conversationId);
    } catch (error) {
      console.error('删除会话失败:', error);
      // 仅把这一条插回原位置，保留期间发生的其它改动
      if (removedConversation) {
        setConversations((prev) => {
          if (prev.some((c) => c.id === conversationId)) return prev;
          const next = [...prev];
          next.splice(Math.min(removedIndex, next.length), 0, removedConversation);
          return next;
        });
      }
      if (previousCurrent?.id === conversationId) {
        setCurrentConversationState(previousCurrent);
      }
    } finally {
      deletingIdsRef.current.delete(conversationId);
    }
  }, [currentConversation]);

  // 删除后自动选中下一个可用会话（用户主动新建时不触发）
  useEffect(() => {
    if (intentNewConversationRef.current) {
      // 主动新建：消费标记后直接返回，保持 null（显示欢迎页）
      intentNewConversationRef.current = false;
      return;
    }
    if (hasInitializedRef.current && currentConversation === null && conversations.length > 0) {
      setCurrentConversationState(conversations[0]);
    }
  }, [currentConversation, conversations]);

  /* ---- 重命名会话（乐观 + API） ---- */
  const handleRenameConversation = useCallback(async (conversationId: number, newTitle: string) => {
    // 乐观更新
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, title: newTitle } : c)),
    );
    setCurrentConversationState((cur) =>
      cur?.id === conversationId ? { ...cur, title: newTitle } : cur,
    );
    try {
      await api.updateConversation(conversationId, newTitle);
    } catch (error) {
      console.error('重命名会话失败:', error);
      await loadConversations();
    }
  }, [loadConversations]);

  /* ---- 置顶会话（本地操作，移到列表头部） ---- */
  const handlePinConversation = useCallback((conversationId: number) => {
    setConversations((prev) => {
      const conversation = prev.find((c) => c.id === conversationId);
      if (!conversation) return prev;
      // 移除该会话，然后加到头部
      const rest = prev.filter((c) => c.id !== conversationId);
      return [conversation, ...rest];
    });
  }, []);


  /* ---- 仅本地更新标题（流式拿到标题时） ---- */
  const handleUpdateConversationTitle = useCallback((conversationId: number, title: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, title } : c)),
    );
    setCurrentConversationState((cur) =>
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
    handlePinConversation,
    handleUpdateConversationTitle,
    handleRefreshConversations,
    handlePrependConversation,
    toggleSidebar,
  };
}

/**
 * ChatRuntimeProvider — assistant-ui ExternalStoreRuntime 适配层
 *
 * 只负责**组合**：取消息缓存 → 取消息变更原语 → 取流式状态机 → 组装 runtime。
 * 具体实现分别位于：
 *  - `lib/chat/convert-message.ts`   后端 Message → ThreadMessageLike（纯函数）
 *  - `hooks/useChatMessageStore.ts`  消息列表变更原语
 *  - `hooks/useChatStreaming.ts`     流式状态机（onNew / onCancel / onRegenerateLastAssistant）
 */

import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
} from 'react';
import {
  useExternalStoreRuntime,
  AssistantRuntimeProvider,
  type ThreadMessageLike,
  type ExternalStoreThreadListAdapter,
} from '@assistant-ui/react';
import type { Message, Conversation } from '@/types/chat';
import { useMessageCache } from '@/hooks/useMessageCache';
import { useChatMessageStore } from '@/hooks/useChatMessageStore';
import { useChatStreaming } from '@/hooks/useChatStreaming';
import { convertMessage } from '@/lib/chat/convert-message';
import { CHAT_UX } from '@/lib/chat-ux-config';

const CHAT_RUNTIME_DEBUG = import.meta.env.DEV;

/* ------------------------------------------------------------------ */
/*  Provider Props                                                     */
/* ------------------------------------------------------------------ */

export interface ChatRuntimeProviderProps {
  children: ReactNode;
  currentConversation: Conversation | null;
  onConversationChange: (conv: Conversation | null) => void;
  conversations: Conversation[];
  onUpdateConversationTitle: (conversationId: number, title: string) => void;
  onRefreshConversations: () => void;
  /** 将新建会话追加到列表（不触发全量刷新） */
  onPrependConversation: (conv: Conversation) => void;
  onSuggestedQuestionsChange: (questions: string[]) => void;
}

// 向后兼容
export type MyRuntimeProviderProps = ChatRuntimeProviderProps;

/* ------------------------------------------------------------------ */
/*  Provider 组件                                                       */
/* ------------------------------------------------------------------ */

export function ChatRuntimeProvider({
  children,
  currentConversation,
  onConversationChange,
  conversations,
  onUpdateConversationTitle,
  onRefreshConversations,
  onPrependConversation,
  onSuggestedQuestionsChange,
}: ChatRuntimeProviderProps) {
  const { clearSuggestionsOnConversationSwitch, enableDebugLogs } = CHAT_UX.runtime;

  /* ---------- 消息缓存（加载 + 清理） ---------- */
  const { allMessages, setAllMessages, clearConversation } = useMessageCache(
    currentConversation?.id,
    conversations,
  );

  /* ---------- 消息变更原语 ---------- */
  const messageStore = useChatMessageStore(setAllMessages);

  /* ---------- 流式状态机 ---------- */
  const {
    onNew,
    onCancel,
    cleanupDeletedConversation,
    currentConvRef,
    conversationsRef,
  } = useChatStreaming({
    currentConversation,
    conversations,
    allMessages,
    setAllMessages,
    clearConversation,
    store: messageStore,
    onConversationChange,
    onUpdateConversationTitle,
    onPrependConversation,
    onRefreshConversations,
    onSuggestedQuestionsChange,
  });

  useEffect(() => {
    if (!clearSuggestionsOnConversationSwitch) return;
    onSuggestedQuestionsChange([]);
  }, [clearSuggestionsOnConversationSwitch, currentConversation?.id, onSuggestedQuestionsChange]);

  /* ---------- 当前会话消息 ---------- */
  const currentConvId = currentConversation?.id;

  const currentMsgs: Message[] = useMemo(
    () =>
      currentConvId != null && Array.isArray(allMessages[currentConvId])
        ? allMessages[currentConvId]
        : [],
    [allMessages, currentConvId],
  );

  const isRunning = currentMsgs.some(
    (m) => m.sender === 'assistant' && (m.status === 'pending' || m.status === 'in_progress'),
  );

  const threadMessages: ThreadMessageLike[] = useMemo(
    () => currentMsgs.map(convertMessage),
    [currentMsgs],
  );

  /* ---------- 线程列表适配 ---------- */
  const threadConvId = currentConversation?.id;

  // refs 在 useMemo 工厂内定义但仅在事件回调中执行，不违反 render 期访问原则
  const threadListAdapter: ExternalStoreThreadListAdapter = useMemo(() => ({
    threadId: threadConvId != null ? String(threadConvId) : undefined,
    threads: conversations.map((c) => ({
      threadId: String(c.id),
      title: c.title || `会话 ${c.id}`,
      status: 'regular' as const,
      id: String(c.id),
    })),
    onSwitchToNewThread: () => {
      void onCancel();
      currentConvRef.current = null;
      onConversationChange(null);
    },
    onSwitchToThread: (threadId) => {
      void onCancel();
      const conv = conversationsRef.current.find((c) => String(c.id) === threadId);
      if (conv) {
        currentConvRef.current = conv;
        onConversationChange(conv);
      }
    },
    onDelete: (threadId) => cleanupDeletedConversation(Number(threadId)),
  }), [threadConvId, conversations, onCancel, onConversationChange, cleanupDeletedConversation, currentConvRef, conversationsRef]);

  /* ---------- 反馈适配（避免未配置时报错） ---------- */
  const feedbackAdapter = useMemo(() => ({
    submit: async (feedback: unknown) => {
      if (enableDebugLogs) {
        console.debug('消息反馈已提交（本地）:', feedback);
      }
    },
  }), [enableDebugLogs]);

  /* ---------- Runtime ---------- */
  const identityConverter = useCallback((m: ThreadMessageLike) => m, []);

  const runtimeStore = useMemo(() => ({
    messages: threadMessages,
    isRunning,
    convertMessage: identityConverter,
    onNew,
    onCancel,
    adapters: {
      threadList: threadListAdapter,
      feedback: feedbackAdapter,
    },
  }), [threadMessages, isRunning, identityConverter, onNew, onCancel, threadListAdapter, feedbackAdapter]);

  const runtime = useExternalStoreRuntime(runtimeStore);

  useEffect(() => {
    if (!CHAT_RUNTIME_DEBUG) return;
    console.debug('[ChatRuntimeProvider] state', {
      currentConversationId: currentConversation?.id ?? null,
      conversationCount: conversations.length,
      threadConvId: threadConvId ?? null,
      messageCount: threadMessages.length,
      isRunning,
    });
  }, [currentConversation?.id, conversations.length, threadConvId, threadMessages.length, isRunning]);

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      {children}
    </AssistantRuntimeProvider>
  );
}

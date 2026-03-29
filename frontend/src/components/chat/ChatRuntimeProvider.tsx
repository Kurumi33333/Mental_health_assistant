/**
 * ChatRuntimeProvider — assistant-ui ExternalStoreRuntime 适配层
 *
 * 职责：
 *  1. 持有所有会话 (threads) 的消息缓存
 *  2. 将 api.sendMessageStream SSE 协议桥接到 assistant-ui
 *  3. 通过 ExternalStoreThreadListAdapter 暴露多会话管理
 *  4. 向子组件提供 <AssistantRuntimeProvider>
 */

import {
  type ReactNode,
  useState,
  useCallback,
  useRef,
  useEffect,
} from 'react';
import {
  useExternalStoreRuntime,
  AssistantRuntimeProvider,
  type ThreadMessageLike,
  type AppendMessage,
  type ExternalStoreThreadListAdapter,
} from '@assistant-ui/react';
import { api } from '@/services/api';
import type { Message, Conversation } from '@/services/api';
import { useMessageCache } from '@/hooks/useMessageCache';

/* ------------------------------------------------------------------ */
/*  工具函数                                                            */
/* ------------------------------------------------------------------ */

/** 后端 Message → assistant-ui ThreadMessageLike */
const convertMessage = (msg: Message): ThreadMessageLike => ({
  id: String(msg.id),
  role: msg.sender === 'user' ? 'user' : 'assistant',
  content: [{ type: 'text' as const, text: msg.content }],
  createdAt: new Date(msg.created_at),
});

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
  /* ---------- 消息缓存（加载 + 清理） ---------- */
  const { allMessages, setAllMessages, clearConversation } = useMessageCache(
    currentConversation?.id,
    conversations,
  );
  const [isRunning, setIsRunning] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const streamingContentRef = useRef('');
  const streamingMsgIdRef = useRef<number | null>(null);
  const streamingConvIdRef = useRef<number | null>(null);
  const streamingTaskIdRef = useRef<string | null>(null);
  const streamingProviderMessageIdRef = useRef<string | null>(null);
  const userCanceledRef = useRef(false);
  const cancelInFlightRef = useRef(false);

  // ★ 用 ref 持有最新值，避免回调中的闭包过期问题
  const currentConvRef = useRef(currentConversation);
  useEffect(() => {
    currentConvRef.current = currentConversation;
  }, [currentConversation]);

  const conversationsRef = useRef(conversations);
  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  useEffect(() => {
    onSuggestedQuestionsChange([]);
  }, [currentConversation?.id, onSuggestedQuestionsChange]);

  /* ---------- 加载历史消息 & 监听删除（已移至 useMessageCache） ---------- */

  /* ---------- 监听 conversations 变化，中止被删除对话的生成 ---------- */
  useEffect(() => {
    const activeIds = new Set(conversations.map((c) => c.id));

    // 如果正在生成的对话已被删除 → 中止
    const runningId = streamingConvIdRef.current;
    if (
      isRunning &&
      runningId &&
      !activeIds.has(runningId)
    ) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      setIsRunning(false);
      streamingMsgIdRef.current = null;
      streamingConvIdRef.current = null;
    }
  }, [conversations, isRunning]);

  /* ---------- 当前会话消息 ---------- */
  const currentMsgs: Message[] =
    currentConversation && Array.isArray(allMessages[currentConversation.id])
      ? allMessages[currentConversation.id]
      : [];

  const threadMessages: ThreadMessageLike[] = currentMsgs.map(convertMessage);

  /* ---------- 处理删除（仅本地清理） ---------- */
  /**
   * 终止该会话正在进行的流式生成并清理消息缓存。
   * 不调用 API —— API 删除由 ConversationList 侧边栏的删除按钮
   * 通过 chat.handleDeleteConversation 直接处理，避免重复请求。
   */
  const cleanupDeletedConversation = useCallback(
    (conversationId: number) => {
      if (conversationId === streamingConvIdRef.current && abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
        setIsRunning(false);
        streamingMsgIdRef.current = null;
        streamingConvIdRef.current = null;
      }
      clearConversation(conversationId);
    },
    [clearConversation],
  );

  /* ---------- 核心：发送新消息 ---------- */
  const onNew = useCallback(
    async (message: AppendMessage) => {
      if (message.content.length === 0 || message.content[0]?.type !== 'text') return;

      const userText = message.content[0].text;
      streamingContentRef.current = '';
      streamingTaskIdRef.current = null;
      streamingProviderMessageIdRef.current = null;
      userCanceledRef.current = false;
      cancelInFlightRef.current = false;
      onSuggestedQuestionsChange([]);

      // 如果没有当前会话，先创建
      let convId = currentConvRef.current?.id;
      let isNewConversation = false;
      let newConv: Conversation | null = null;

      if (!convId) {
        try {
          newConv = await api.createConversation();
          
          // 检查在创建会话期间，用户是否已经切换到了其他会话或删除了当前会话
          // 如果 currentConvRef.current 不再是 null，说明用户在此期间点击了其他会话或执行了其他操作
          if (currentConvRef.current !== null) {
            console.log('检测到会话切换，停止新会话流初始化');
            return;
          }

          convId = newConv.id;
          isNewConversation = true;
          // 立即把新会话推到列表 & 选中，使欢迎页消失
          onPrependConversation(newConv);
          onConversationChange(newConv);
          currentConvRef.current = newConv;
        } catch (err) {
          console.error('创建会话失败:', err);
          return;
        }
      }

      const cid = convId!;
      
      // 再次检查会话是否有效（可能在上面的异步操作中被删除了）
      const isStillActive = conversationsRef.current.some(c => c.id === cid) || isNewConversation;
      if (!isStillActive) {
        console.log('会话不再有效，取消发送消息');
        return;
      }

      // 创建临时消息对
      const tempUserId = Date.now();
      const tempAssistantId = tempUserId + 1;

      const tempUserMsg: Message = {
        id: tempUserId,
        conversation_id: cid,
        sender: 'user',
        content: userText,
        created_at: new Date().toISOString(),
      };
      const tempAssistantMsg: Message = {
        id: tempAssistantId,
        conversation_id: cid,
        sender: 'assistant',
        content: '',
        created_at: new Date().toISOString(),
      };

      setAllMessages((prev) => ({
        ...prev,
        [cid]: [...(prev[cid] || []), tempUserMsg, tempAssistantMsg],
      }));

      setIsRunning(true);
      streamingMsgIdRef.current = tempAssistantId;
      streamingConvIdRef.current = cid;

      abortControllerRef.current = new AbortController();

      try {
        await api.sendMessageStream(
          { conversation_id: cid, message: userText },
          (event) => {
            if (event.task_id) {
              streamingTaskIdRef.current = event.task_id;
            }
            if (event.message_id) {
              streamingProviderMessageIdRef.current = event.message_id;
            }

            if (event.event === 'conversation_id') {
              // ★ 使用 ref 读取最新值，避免闭包过期
              if (event.title) {
                const conv = currentConvRef.current;
                if (conv) {
                  const updated = { ...conv, title: event.title };
                  onConversationChange(updated);
                  currentConvRef.current = updated;
                }
                onUpdateConversationTitle(cid, event.title);
              }
            } else if (event.event === 'message') {
              const newContent = event.answer || '';
              streamingContentRef.current += newContent;
              const content = streamingContentRef.current;
              const msgId = streamingMsgIdRef.current;
              if (msgId == null) return;

              setAllMessages((prev) => {
                const msgs = prev[cid] || [];
                const idx = msgs.findIndex((m) => m.id === msgId);
                if (idx === -1) return prev;
                const next = [...msgs];
                next[idx] = { ...next[idx], content };
                return { ...prev, [cid]: next };
              });
            } else if (event.event === 'message_end') {
              // Chat 应用发出 message_end —— 提前触发，无需等 finally
              // Chatflow 不发此事件，由 finally 统一兜底
            }
          },
          (error) => {
            // SSE 内部错误（非网络层）
            console.error('发送逻辑错误:', error);
            streamingContentRef.current = '';
          },
          abortControllerRef.current.signal,
        );
      } catch (error: unknown) {
        // 网络层异常（AbortError / 连接失败）
        const isAbort = error instanceof Error && error.name === 'AbortError';
        if (!isAbort) {
          console.error('会话流发生网络错误:', error);
        }
        streamingContentRef.current = '';
      } finally {
        const canceledByUser = userCanceledRef.current;
        const providerMessageId = streamingProviderMessageIdRef.current;
        const convId = streamingConvIdRef.current;
        const msgId = streamingMsgIdRef.current;

        if (canceledByUser && convId != null && msgId != null) {
          const partial = streamingContentRef.current.trim();
          const stopHint = '已停止生成';
          setAllMessages((prev) => {
            const msgs = prev[convId] || [];
            const idx = msgs.findIndex((m) => m.id === msgId);
            if (idx === -1) return prev;

            const current = msgs[idx].content || '';
            if (current.includes(stopHint)) return prev;

            const next = [...msgs];
            next[idx] = {
              ...next[idx],
              content: partial ? `${partial}\n\n${stopHint}` : stopHint,
            };
            return { ...prev, [convId]: next };
          });
        }

        // ★ 无论流如何结束（正常/message_end/Chatflow/abort/报错），
        //   都保证 isRunning 归 false、所有 ref 清零
        setIsRunning(false);
        streamingMsgIdRef.current = null;
        streamingConvIdRef.current = null;
        abortControllerRef.current = null;
        streamingTaskIdRef.current = null;
        streamingProviderMessageIdRef.current = null;
        userCanceledRef.current = false;
        cancelInFlightRef.current = false;

        if (providerMessageId && !canceledByUser) {
          try {
            const suggested = await api.getSuggestedQuestions(providerMessageId);
            onSuggestedQuestionsChange(suggested.data || []);
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            if (!msg.toLowerCase().includes('suggested questions is disabled')) {
              console.warn('获取建议问题失败:', err);
            }
            onSuggestedQuestionsChange([]);
          }
        }

        // 新建会话完成后刷新列表（对 Chat 和 Chatflow 均有效）
        if (isNewConversation) {
          onRefreshConversations();
        }
      }
    },
    // ★ 减少不必要的依赖 — 通过 ref 读取最新值
    [onConversationChange, onRefreshConversations, onSuggestedQuestionsChange, onUpdateConversationTitle, onPrependConversation, setAllMessages],
  );

  /* ---------- 取消生成 ---------- */
  const onCancel = useCallback(async () => {
    if (cancelInFlightRef.current) return;
    cancelInFlightRef.current = true;
    userCanceledRef.current = true;

    const convId = streamingConvIdRef.current;
    const msgId = streamingMsgIdRef.current;
    const partial = streamingContentRef.current.trim();
    const stopHint = '已停止生成';

    // 提前写入可视反馈，避免中止时出现空白气泡。
    if (convId != null && msgId != null) {
      setAllMessages((prev) => {
        const msgs = prev[convId] || [];
        const idx = msgs.findIndex((m) => m.id === msgId);
        if (idx === -1) return prev;

        const current = msgs[idx].content || '';
        if (current.includes(stopHint)) return prev;

        const next = [...msgs];
        next[idx] = {
          ...next[idx],
          content: partial ? `${partial}\n\n${stopHint}` : stopHint,
        };
        return { ...prev, [convId]: next };
      });
    }

    const taskId = streamingTaskIdRef.current;
    if (taskId) {
      try {
        await api.stopMessageGeneration(taskId);
      } catch (err) {
        console.warn('停止远端生成失败，将执行本地中止:', err);
      }
    }

    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsRunning(false);
  }, [setAllMessages]);

  /* ---------- 线程列表适配 ---------- */
  const threadListAdapter: ExternalStoreThreadListAdapter = {
    threadId: currentConversation ? String(currentConversation.id) : undefined,
    threads: conversations.map((c) => ({
      threadId: String(c.id),
      title: c.title || `会话 ${c.id}`,
      status: 'regular' as const,
      id: String(c.id),
    })),
    onSwitchToNewThread: () => onConversationChange(null),
    onSwitchToThread: (threadId) => {
      const conv = conversationsRef.current.find((c) => String(c.id) === threadId);
      if (conv) onConversationChange(conv);
    },
    onDelete: (threadId) => cleanupDeletedConversation(Number(threadId)),
  };

  /* ---------- Runtime ---------- */
  const runtime = useExternalStoreRuntime({
    messages: threadMessages,
    isRunning,
    convertMessage: (m: ThreadMessageLike) => m,
    onNew,
    onCancel,
    adapters: { threadList: threadListAdapter },
  });

  /* ---------- 卸载清理 ---------- */
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      {children}
    </AssistantRuntimeProvider>
  );
}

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
  useCallback,
  useRef,
  useEffect,
  useMemo,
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
import { CHAT_UX } from '@/lib/chat-ux-config';

const CHAT_RUNTIME_DEBUG = import.meta.env.DEV;

/* ------------------------------------------------------------------ */
/*  工具函数                                                            */
/* ------------------------------------------------------------------ */

/** 后端 Message → assistant-ui ThreadMessageLike */
const convertMessage = (msg: Message): ThreadMessageLike => {
  let text = msg.content || '';

  if (msg.status === 'interrupted' && !text.includes('已停止生成')) {
    text = text ? `${text}\n\n[已停止生成]` : '[已停止生成]';
  }

  if (msg.status === 'error' && !text.includes('生成失败')) {
    text = text ? `${text}\n\n[生成失败]` : '[生成失败]';
  }

  return {
    id: String(msg.id),
    role: msg.sender === 'user' ? 'user' : 'assistant',
    content: [{ type: 'text' as const, text }],
    createdAt: new Date(msg.created_at),
  };
};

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
  const {
    stopHintText,
    stopHintSeparator,
    stopMessageIdOffset,
    assistantTempMessageIdOffset,
    suggestedDisabledKeyword,
    suggestedFetchOnComplete,
    clearSuggestionsOnConversationSwitch,
    enableDebugLogs,
    warnOnStopRemoteFailure,
    warnOnSuggestedFetchFailure,
  } = CHAT_UX.runtime;

  /* ---------- 消息缓存（加载 + 清理） ---------- */
  const { allMessages, setAllMessages, clearConversation } = useMessageCache(
    currentConversation?.id,
    conversations,
  );

  const abortControllerRef = useRef<AbortController | null>(null);
  const streamingContentRef = useRef('');
  const streamingMsgIdRef = useRef<number | null>(null);
  const streamingConvIdRef = useRef<number | null>(null);
  const streamingTaskIdRef = useRef<string | null>(null);
  const streamingProviderMessageIdRef = useRef<string | null>(null);
  const activeStreamKeyRef = useRef<string | null>(null);
  const userCanceledRef = useRef(false);
  const cancelInFlightRef = useRef(false);
  // ★ 并发创建会话保护：复用同一个 Promise 防止重复创建
  const creatingConversationRef = useRef<Promise<Conversation> | null>(null);

  // ★ 用 ref 持有最新值，避免回调中的闭包过期问题。
  // 关键路径（onNew / onSwitchToThread / onSwitchToNewThread）
  // 在事件处理中同步更新 ref，无需在 render 中写入。
  const currentConvRef = useRef(currentConversation);
  const conversationsRef = useRef(conversations);

  useEffect(() => {
    currentConvRef.current = currentConversation;
  }, [currentConversation]);

  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  useEffect(() => {
    if (!clearSuggestionsOnConversationSwitch) return;
    onSuggestedQuestionsChange([]);
  }, [clearSuggestionsOnConversationSwitch, currentConversation?.id, onSuggestedQuestionsChange]);

  /* ---------- 加载历史消息 & 监听删除（已移至 useMessageCache） ---------- */

  /* ---------- 监听 conversations 变化，中止被删除对话的生成 ---------- */
  useEffect(() => {
    const activeIds = new Set(conversations.map((c) => c.id));

    // 如果正在生成的对话已被删除 → 中止
    const runningId = streamingConvIdRef.current;
    if (runningId && !activeIds.has(runningId)) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      streamingMsgIdRef.current = null;
      streamingConvIdRef.current = null;
    }
  }, [conversations]);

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

  const appendMessagePair = useCallback((cid: number, userMsg: Message, assistantMsg: Message) => {
    setAllMessages((prev) => ({
      ...prev,
      [cid]: [...(prev[cid] || []), userMsg, assistantMsg],
    }));
  }, [setAllMessages]);

  const appendAssistantChunk = useCallback((cid: number, msgId: number, chunk: string) => {
    if (!chunk) return;
    setAllMessages((prev) => {
      const msgs = prev[cid] || [];
      const idx = msgs.findIndex((m) => m.id === msgId);
      if (idx === -1) return prev;
      const next = [...msgs];
      next[idx] = {
        ...next[idx],
        content: `${next[idx].content || ''}${chunk}`,
        status: 'in_progress',
      };
      return { ...prev, [cid]: next };
    });
  }, [setAllMessages]);

  const setAssistantStatus = useCallback(
    (
      cid: number,
      msgId: number,
      status: Message['status'],
      patch?: Partial<Message>,
    ) => {
      setAllMessages((prev) => {
        const msgs = prev[cid] || [];
        const idx = msgs.findIndex((m) => m.id === msgId);
        if (idx === -1) return prev;
        const next = [...msgs];
        next[idx] = { ...next[idx], ...patch, status };
        return { ...prev, [cid]: next };
      });
    },
    [setAllMessages],
  );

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

      // 如果没有当前会话，先创建（带并发保护）
      let convId = currentConvRef.current?.id;
      let isNewConversation = false;
      let newConv: Conversation | null = null;

      if (!convId) {
        try {
          if (creatingConversationRef.current) {
            // 另一次 onNew 正在创建会话，复用同一 Promise 避免重复创建
            newConv = await creatingConversationRef.current;
          } else {
            const p = api.createConversation();
            creatingConversationRef.current = p;
            try {
              newConv = await p;
            } finally {
              creatingConversationRef.current = null;
            }
          }

          // 检查在创建会话期间，用户是否已经切换到了其他会话
          if (currentConvRef.current !== null) {
            if (enableDebugLogs) {
              console.log('检测到会话切换，停止新会话流初始化');
            }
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
        if (enableDebugLogs) {
          console.log('会话不再有效，取消发送消息');
        }
        return;
      }

      // 创建临时消息对
      const tempUserId = Date.now();
      const tempAssistantId = tempUserId + assistantTempMessageIdOffset;
      const streamKey = `${cid}:${tempAssistantId}`;
      activeStreamKeyRef.current = streamKey;

      const tempUserMsg: Message = {
        id: tempUserId,
        conversation_id: cid,
        sender: 'user',
        content: userText,
        status: 'completed',
        created_at: new Date().toISOString(),
      };

      const tempAssistantMsg: Message = {
        id: tempAssistantId,
        conversation_id: cid,
        sender: 'assistant',
        content: '',
        status: 'pending',
        created_at: new Date().toISOString(),
      };
      appendMessagePair(cid, tempUserMsg, tempAssistantMsg);

      streamingMsgIdRef.current = tempAssistantId;
      streamingConvIdRef.current = cid;

      abortControllerRef.current = new AbortController();

      try {
        await api.sendMessageStream(
          { conversation_id: cid, message: userText },
          (event) => {
            if (activeStreamKeyRef.current !== streamKey) return;

            if (event.task_id) {
              streamingTaskIdRef.current = event.task_id;
            }
            if (event.message_id) {
              streamingProviderMessageIdRef.current = event.message_id;
            }

            // 用户已主动停止后，忽略迟到的流式内容，避免 UI 状态回摆。
            if (userCanceledRef.current && event.event === 'message') {
              return;
            }

            if (event.event === 'conversation_id' || event.event === 'conversation_title') {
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
              const content = streamingContentRef.current;
              const msgId = streamingMsgIdRef.current;
              if (msgId == null) return;

              if (!newContent) return;
              streamingContentRef.current = `${content}${newContent}`;
              appendAssistantChunk(cid, msgId, newContent);
            } else if (event.event === 'message_end') {
              const msgId = streamingMsgIdRef.current;
              if (msgId != null) {
                setAssistantStatus(cid, msgId, 'completed');
              }
            } else if (event.event === 'error') {
              const msgId = streamingMsgIdRef.current;
              if (msgId != null) {
                setAssistantStatus(cid, msgId, 'error');
              }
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
        const isCurrentStream = activeStreamKeyRef.current === streamKey;
        const canceledByUser = userCanceledRef.current;
        const providerMessageId = streamingProviderMessageIdRef.current;
        const convId = streamingConvIdRef.current;
        const msgId = streamingMsgIdRef.current;

        if (canceledByUser && convId != null && msgId != null) {
          const partial = streamingContentRef.current.trim();
          setAllMessages((prev) => {
            const msgs = prev[convId] || [];
            const idx = msgs.findIndex((m) => m.id === msgId);
            if (idx === -1) return prev;

            const current = msgs[idx].content || '';
            if (current.includes(stopHintText)) return prev;

            const next = [...msgs];
            next[idx] = {
              ...next[idx],
              content: partial ? `${partial}${stopHintSeparator}${stopHintText}` : stopHintText,
              status: 'interrupted',
            };
            return { ...prev, [convId]: next };
          });
        }

        // ★ 无论流如何结束（正常/message_end/Chatflow/abort/报错），
        //   都保证 isRunning 归 false、所有 ref 清零
        streamingMsgIdRef.current = null;
        streamingConvIdRef.current = null;
        abortControllerRef.current = null;
        streamingTaskIdRef.current = null;
        streamingProviderMessageIdRef.current = null;
        userCanceledRef.current = false;
        cancelInFlightRef.current = false;
        if (isCurrentStream) {
          activeStreamKeyRef.current = null;
        }

        if (suggestedFetchOnComplete && providerMessageId && !canceledByUser) {
          try {
            const suggested = await api.getSuggestedQuestions(providerMessageId);
            onSuggestedQuestionsChange(suggested.data || []);
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            if (warnOnSuggestedFetchFailure && !msg.toLowerCase().includes(suggestedDisabledKeyword)) {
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
    [
      appendAssistantChunk,
      appendMessagePair,
      assistantTempMessageIdOffset,
      enableDebugLogs,
      onConversationChange,
      onRefreshConversations,
      onSuggestedQuestionsChange,
      onUpdateConversationTitle,
      onPrependConversation,
      setAllMessages,
      setAssistantStatus,
      stopHintSeparator,
      stopHintText,
      suggestedDisabledKeyword,
      suggestedFetchOnComplete,
      warnOnSuggestedFetchFailure,
    ],
  );

  /* ---------- 取消生成 ---------- */
  const onCancel = useCallback(async () => {
    if (cancelInFlightRef.current) return;
    cancelInFlightRef.current = true;
    userCanceledRef.current = true;

    const convId = streamingConvIdRef.current;
    const msgId = streamingMsgIdRef.current;
    const partial = streamingContentRef.current.trim();

    // 提前写入可视反馈，避免中止时出现空白气泡。
    if (convId != null && msgId != null) {
      setAllMessages((prev) => {
        const msgs = prev[convId] || [];
        const idx = msgs.findIndex((m) => m.id === msgId);
        if (idx === -1) return prev;

        const current = msgs[idx].content || '';
        if (current.includes(stopHintText)) return prev;

        const next = [...msgs];
        next[idx] = {
          ...next[idx],
          content: partial ? `${partial}${stopHintSeparator}${stopHintText}` : stopHintText,
          status: 'interrupted',
        };
        return { ...prev, [convId]: next };
      });
    } else if (convId != null && msgId == null) {
      // 首 token 前被停止时，也要给出明确的助手反馈。
      const stopMsgId = Date.now() + stopMessageIdOffset;
      setAllMessages((prev) => {
        const msgs = prev[convId] || [];
        const alreadyStopped = msgs.some(
          (m) => m.sender === 'assistant' && m.content.includes(stopHintText),
        );
        if (alreadyStopped) return prev;

        return {
          ...prev,
          [convId]: [
            ...msgs,
            {
              id: stopMsgId,
              conversation_id: convId,
              sender: 'assistant',
              content: stopHintText,
              status: 'interrupted',
              created_at: new Date().toISOString(),
            },
          ],
        };
      });
      streamingMsgIdRef.current = stopMsgId;
      streamingContentRef.current = stopHintText;
    }

    const taskId = streamingTaskIdRef.current;
    if (taskId) {
      try {
        await api.stopMessageGeneration(taskId);
      } catch (err) {
        if (warnOnStopRemoteFailure) {
          console.warn('停止远端生成失败，将执行本地中止:', err);
        }
      }
    }

    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
  }, [setAllMessages, stopHintSeparator, stopHintText, stopMessageIdOffset, warnOnStopRemoteFailure]);

  const onRegenerateLastAssistant = useCallback(async () => {
    const conv = currentConvRef.current;
    if (!conv) return;

    const cid = conv.id;
    const msgs = allMessages[cid] || [];
    if (msgs.length === 0) return;

    let assistantIdx = -1;
    for (let i = msgs.length - 1; i >= 0; i -= 1) {
      if (msgs[i].sender === 'assistant') {
        assistantIdx = i;
        break;
      }
    }
    if (assistantIdx === -1) return;

    let userIdx = -1;
    for (let i = assistantIdx - 1; i >= 0; i -= 1) {
      if (msgs[i].sender === 'user') {
        userIdx = i;
        break;
      }
    }
    if (userIdx === -1) return;

    const userText = msgs[userIdx].content?.trim();
    if (!userText) return;

    userCanceledRef.current = false;
    cancelInFlightRef.current = false;
    streamingContentRef.current = '';
    streamingTaskIdRef.current = null;
    streamingProviderMessageIdRef.current = null;
    onSuggestedQuestionsChange([]);

    abortControllerRef.current?.abort();
    abortControllerRef.current = null;

    const tempAssistantId = Date.now() + assistantTempMessageIdOffset;
    const streamKey = `${cid}:${tempAssistantId}:regenerate`;
    activeStreamKeyRef.current = streamKey;

    setAllMessages((prev) => {
      const list = [...(prev[cid] || [])];

      let latestAssistantIdx = -1;
      for (let i = list.length - 1; i >= 0; i -= 1) {
        if (list[i].sender === 'assistant') {
          latestAssistantIdx = i;
          break;
        }
      }
      if (latestAssistantIdx === -1) return prev;

      list[latestAssistantIdx] = {
        id: tempAssistantId,
        conversation_id: cid,
        sender: 'assistant',
        content: '',
        status: 'pending',
        created_at: new Date().toISOString(),
      };

      return {
        ...prev,
        [cid]: list,
      };
    });

    streamingMsgIdRef.current = tempAssistantId;
    streamingConvIdRef.current = cid;
    abortControllerRef.current = new AbortController();

    try {
      await api.sendMessageStream(
        { conversation_id: cid, message: userText },
        (event) => {
          if (activeStreamKeyRef.current !== streamKey) return;

          if (event.task_id) {
            streamingTaskIdRef.current = event.task_id;
          }
          if (event.message_id) {
            streamingProviderMessageIdRef.current = event.message_id;
          }

          if (userCanceledRef.current && event.event === 'message') {
            return;
          }

          if (event.event === 'message') {
            const newContent = event.answer || '';
            const content = streamingContentRef.current;
            const msgId = streamingMsgIdRef.current;
            if (msgId == null || !newContent) return;
            streamingContentRef.current = `${content}${newContent}`;
            appendAssistantChunk(cid, msgId, newContent);
          } else if (event.event === 'message_end') {
            const msgId = streamingMsgIdRef.current;
            if (msgId != null) {
              setAssistantStatus(cid, msgId, 'completed');
            }
          } else if (event.event === 'error') {
            const msgId = streamingMsgIdRef.current;
            if (msgId != null) {
              setAssistantStatus(cid, msgId, 'error');
            }
          }
        },
        (error) => {
          console.error('重新生成逻辑错误:', error);
          streamingContentRef.current = '';
        },
        abortControllerRef.current.signal,
      );
    } catch (error: unknown) {
      const isAbort = error instanceof Error && error.name === 'AbortError';
      if (!isAbort) {
        console.error('重新生成网络错误:', error);
      }
      streamingContentRef.current = '';
    } finally {
      const isCurrentStream = activeStreamKeyRef.current === streamKey;
      const canceledByUser = userCanceledRef.current;
      const providerMessageId = streamingProviderMessageIdRef.current;
      const convId = streamingConvIdRef.current;
      const msgId = streamingMsgIdRef.current;

      if (canceledByUser && convId != null && msgId != null) {
        const partial = streamingContentRef.current.trim();
        setAllMessages((prev) => {
          const list = prev[convId] || [];
          const idx = list.findIndex((m) => m.id === msgId);
          if (idx === -1) return prev;

          const current = list[idx].content || '';
          if (current.includes(stopHintText)) return prev;

          const next = [...list];
          next[idx] = {
            ...next[idx],
            content: partial ? `${partial}${stopHintSeparator}${stopHintText}` : stopHintText,
            status: 'interrupted',
          };
          return { ...prev, [convId]: next };
        });
      }

      streamingMsgIdRef.current = null;
      streamingConvIdRef.current = null;
      abortControllerRef.current = null;
      streamingTaskIdRef.current = null;
      streamingProviderMessageIdRef.current = null;
      userCanceledRef.current = false;
      cancelInFlightRef.current = false;
      if (isCurrentStream) {
        activeStreamKeyRef.current = null;
      }

      if (suggestedFetchOnComplete && providerMessageId && !canceledByUser) {
        try {
          const suggested = await api.getSuggestedQuestions(providerMessageId);
          onSuggestedQuestionsChange(suggested.data || []);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (warnOnSuggestedFetchFailure && !msg.toLowerCase().includes(suggestedDisabledKeyword)) {
            console.warn('获取建议问题失败:', err);
          }
          onSuggestedQuestionsChange([]);
        }
      }
    }
  }, [
    allMessages,
    appendAssistantChunk,
    assistantTempMessageIdOffset,
    onSuggestedQuestionsChange,
    setAllMessages,
    setAssistantStatus,
    stopHintSeparator,
    stopHintText,
    suggestedDisabledKeyword,
    suggestedFetchOnComplete,
    warnOnSuggestedFetchFailure,
  ]);

  useEffect(() => {
    const handler = () => {
      void onRegenerateLastAssistant();
    };

    window.addEventListener('chat:regenerate-last-assistant', handler);
    return () => {
      window.removeEventListener('chat:regenerate-last-assistant', handler);
    };
  }, [onRegenerateLastAssistant]);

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
  }), [threadConvId, conversations, onCancel, onConversationChange, cleanupDeletedConversation]);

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

  const store = useMemo(() => ({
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

  const runtime = useExternalStoreRuntime(store);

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

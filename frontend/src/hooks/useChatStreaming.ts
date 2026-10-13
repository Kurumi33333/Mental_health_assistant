/**
 * useChatStreaming — 聊天流式状态机。
 *
 * 从 ChatRuntimeProvider 抽出（原文件 868 行，其中流式三兄弟占约 511 行）。
 *
 * 职责：
 *  1. 持有全部流式 ref（AbortController / 当前流内容 / 消息 ID / 会话 ID / task_id / 取消标志…）
 *  2. 把 `api.sendMessageStream` 的 SSE 协议桥接为消息列表变更
 *  3. 提供 onNew / onCancel / onRegenerateLastAssistant 三个动作
 *
 * 抽出的三处**共享机制**（拆分前是逐行重复的）：
 *  - `patchStopHint`   ：把「用户主动停止」幂等写回消息内容
 *  - `createStreamEventHandler`：SSE 事件分发（发送与重新生成共用同一套 message/message_end/error 处理）
 *  - `finalizeStream`  ：无论流如何结束都保证 ref 清零 + isRunning 归 false + 拉取建议问题
 *
 * ⚠️ 改这里前必须知道的两条顺序约束：
 *  ① SSE 的 ID 对齐（remap）必须发生在「用户已停止」提前 return **之前**，否则对齐会丢失；
 *  ② `activeStreamKeyRef` 用于丢弃过期流的迟到事件，任何新流都必须先写入新的 streamKey。
 */
import { useCallback, useEffect, useRef } from 'react';
import type { AppendMessage } from '@assistant-ui/react';
import { api } from '@/services/api';
import type { Message, Conversation, StreamMessageEvent } from '@/types/chat';
import { CHAT_UX } from '@/lib/chat-ux-config';
import type { ChatMessageStore } from './useChatMessageStore';

type MessageMap = Record<number, Message[]>;
type SetAllMessages = (updater: React.SetStateAction<MessageMap>) => void;

export interface UseChatStreamingOptions {
  currentConversation: Conversation | null;
  conversations: Conversation[];
  allMessages: MessageMap;
  setAllMessages: SetAllMessages;
  /** 清理被删除会话的消息缓存（来自 useMessageCache） */
  clearConversation: (convId: number) => void;
  /** 消息列表变更原语（来自 useChatMessageStore） */
  store: ChatMessageStore;
  onConversationChange: (conv: Conversation | null) => void;
  onUpdateConversationTitle: (conversationId: number, title: string) => void;
  onPrependConversation: (conv: Conversation) => void;
  onRefreshConversations: () => void;
  onSuggestedQuestionsChange: (questions: string[]) => void;
}

/** 单次流的执行参数。 */
interface RunStreamParams {
  cid: number;
  streamKey: string;
  userText: string;
  /** 日志文案（保留拆分前各自的措辞，便于线上检索） */
  logLabels: { sseError: string; networkError: string };
  /** 仅发送新消息时提供：把临时 ID 对齐为服务端真实 ID */
  remapOnEvent?: (event: StreamMessageEvent) => void;
  /** 仅发送新消息时提供：处理 conversation_id / conversation_title 事件 */
  onConversationMeta?: (event: StreamMessageEvent) => void;
  /** 流结束后是否刷新会话列表（新建会话场景需要） */
  refreshConversationsOnDone?: boolean;
}

export function useChatStreaming({
  currentConversation,
  conversations,
  allMessages,
  setAllMessages,
  clearConversation,
  store,
  onConversationChange,
  onUpdateConversationTitle,
  onPrependConversation,
  onRefreshConversations,
  onSuggestedQuestionsChange,
}: UseChatStreamingOptions) {
  const {
    stopHintText,
    stopHintSeparator,
    stopMessageIdOffset,
    assistantTempMessageIdOffset,
    suggestedDisabledKeyword,
    suggestedFetchOnComplete,
    enableDebugLogs,
    warnOnStopRemoteFailure,
    warnOnSuggestedFetchFailure,
  } = CHAT_UX.runtime;

  const { appendMessagePair, appendAssistantChunk, remapMessageId, setAssistantStatus } = store;

  /* ---------- 流式状态（全部用 ref，避免闭包过期） ---------- */
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamingContentRef = useRef('');
  const streamingMsgIdRef = useRef<number | null>(null);
  const streamingConvIdRef = useRef<number | null>(null);
  const streamingTaskIdRef = useRef<string | null>(null);
  const streamingProviderMessageIdRef = useRef<string | null>(null);
  const activeStreamKeyRef = useRef<string | null>(null);
  const userCanceledRef = useRef(false);
  const cancelInFlightRef = useRef(false);
  /** 并发创建会话保护：复用同一个 Promise 防止重复创建 */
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

  /* ---------- 共享机制 1：停止提示回写（幂等） ---------- */
  const patchStopHint = useCallback((convId: number, msgId: number, partial: string) => {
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
  }, [setAllMessages, stopHintSeparator, stopHintText]);

  /* ---------- 共享机制 2：SSE 事件分发 ---------- */
  const createStreamEventHandler = useCallback(
    (
      cid: number,
      streamKey: string,
      hooks: Pick<RunStreamParams, 'remapOnEvent' | 'onConversationMeta'> = {},
    ) =>
      (event: StreamMessageEvent) => {
        // 丢弃过期流的迟到事件（会话已切换 / 已被新的流取代）
        if (activeStreamKeyRef.current !== streamKey) return;

        if (event.task_id) {
          streamingTaskIdRef.current = event.task_id;
        }
        if (event.message_id) {
          streamingProviderMessageIdRef.current = event.message_id;
        }

        // ★ 必须放在下面的「用户已停止」提前 return 之前，保证 ID 对齐一定发生。
        hooks.remapOnEvent?.(event);

        // 用户已主动停止后，忽略迟到的流式内容，避免 UI 状态回摆。
        if (userCanceledRef.current && event.event === 'message') {
          return;
        }

        if (
          hooks.onConversationMeta &&
          (event.event === 'conversation_id' || event.event === 'conversation_title')
        ) {
          hooks.onConversationMeta(event);
        } else if (event.event === 'message') {
          const newContent = event.answer || '';
          const msgId = streamingMsgIdRef.current;
          if (msgId == null || !newContent) return;
          streamingContentRef.current = `${streamingContentRef.current}${newContent}`;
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
    [appendAssistantChunk, setAssistantStatus],
  );

  /* ---------- 共享机制 3：流收尾 ---------- */
  const finalizeStream = useCallback(async (streamKey: string) => {
    const isCurrentStream = activeStreamKeyRef.current === streamKey;
    const canceledByUser = userCanceledRef.current;
    const providerMessageId = streamingProviderMessageIdRef.current;
    const convId = streamingConvIdRef.current;
    const msgId = streamingMsgIdRef.current;

    if (canceledByUser && convId != null && msgId != null) {
      patchStopHint(convId, msgId, streamingContentRef.current.trim());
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
  }, [
    patchStopHint,
    onSuggestedQuestionsChange,
    suggestedDisabledKeyword,
    suggestedFetchOnComplete,
    warnOnSuggestedFetchFailure,
  ]);

  /* ---------- 单次流的执行骨架 ---------- */
  const runStream = useCallback(async ({
    cid,
    streamKey,
    userText,
    logLabels,
    remapOnEvent,
    onConversationMeta,
    refreshConversationsOnDone,
  }: RunStreamParams) => {
    abortControllerRef.current = new AbortController();

    try {
      await api.sendMessageStream(
        { conversation_id: cid, message: userText },
        createStreamEventHandler(cid, streamKey, { remapOnEvent, onConversationMeta }),
        (error) => {
          // SSE 内部错误（非网络层）
          console.error(`${logLabels.sseError}:`, error);
          streamingContentRef.current = '';
        },
        abortControllerRef.current.signal,
      );
    } catch (error: unknown) {
      // 网络层异常（AbortError / 连接失败）
      const isAbort = error instanceof Error && error.name === 'AbortError';
      if (!isAbort) {
        console.error(`${logLabels.networkError}:`, error);
      }
      streamingContentRef.current = '';
    } finally {
      await finalizeStream(streamKey);
      // 新建会话完成后刷新列表（对 Chat 和 Chatflow 均有效）
      if (refreshConversationsOnDone) {
        onRefreshConversations();
      }
    }
  }, [createStreamEventHandler, finalizeStream, onRefreshConversations]);

  /* ---------- 动作 1：发送新消息 ---------- */
  const onNew = useCallback(async (message: AppendMessage) => {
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
    const isStillActive = conversationsRef.current.some((c) => c.id === cid) || isNewConversation;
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

    await runStream({
      cid,
      streamKey,
      userText,
      logLabels: { sseError: '发送逻辑错误', networkError: '会话流发生网络错误' },
      // ★ 把乐观插入的临时消息 ID 对齐为服务端真实 ID
      remapOnEvent: (event) => {
        if (event.user_message_id) {
          remapMessageId(cid, tempUserId, event.user_message_id);
        }
        if (event.assistant_message_id) {
          const currentAssistantId = streamingMsgIdRef.current;
          if (currentAssistantId != null) {
            remapMessageId(cid, currentAssistantId, event.assistant_message_id);
            // 同步 ref，使后续（如停止提示回写）仍能定位到同一条消息
            streamingMsgIdRef.current = event.assistant_message_id;
          }
        }
      },
      onConversationMeta: (event) => {
        if (!event.title) return;
        // ★ 使用 ref 读取最新值，避免闭包过期
        const conv = currentConvRef.current;
        if (conv) {
          const updated = { ...conv, title: event.title };
          onConversationChange(updated);
          currentConvRef.current = updated;
        }
        onUpdateConversationTitle(cid, event.title);
      },
      refreshConversationsOnDone: isNewConversation,
    });
  }, [
    appendMessagePair,
    assistantTempMessageIdOffset,
    enableDebugLogs,
    onConversationChange,
    onPrependConversation,
    onSuggestedQuestionsChange,
    onUpdateConversationTitle,
    remapMessageId,
    runStream,
  ]);

  /* ---------- 动作 2：取消生成 ---------- */
  const onCancel = useCallback(async () => {
    if (cancelInFlightRef.current) return;
    cancelInFlightRef.current = true;
    userCanceledRef.current = true;

    const convId = streamingConvIdRef.current;
    const msgId = streamingMsgIdRef.current;
    const partial = streamingContentRef.current.trim();

    // 提前写入可视反馈，避免中止时出现空白气泡。
    if (convId != null && msgId != null) {
      patchStopHint(convId, msgId, partial);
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
  }, [patchStopHint, setAllMessages, stopHintText, stopMessageIdOffset, warnOnStopRemoteFailure]);

  /* ---------- 动作 3：重新生成最后一条助手消息 ---------- */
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

    await runStream({
      cid,
      streamKey,
      userText,
      logLabels: { sseError: '重新生成逻辑错误', networkError: '重新生成网络错误' },
    });
  }, [
    allMessages,
    assistantTempMessageIdOffset,
    onSuggestedQuestionsChange,
    runStream,
    setAllMessages,
  ]);

  /* ---------- 删除会话：终止其生成并清理缓存 ---------- */
  /**
   * 终止该会话正在进行的流式生成并清理消息缓存。
   * 不调用 API —— API 删除由 ConversationList 侧边栏的删除按钮
   * 通过 chat.handleDeleteConversation 直接处理，避免重复请求。
   */
  const cleanupDeletedConversation = useCallback((conversationId: number) => {
    if (conversationId === streamingConvIdRef.current && abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      streamingMsgIdRef.current = null;
      streamingConvIdRef.current = null;
    }
    clearConversation(conversationId);
  }, [clearConversation]);

  /* ---------- 副作用 ---------- */

  // 监听 conversations 变化，中止被删除对话的生成
  useEffect(() => {
    const activeIds = new Set(conversations.map((c) => c.id));

    const runningId = streamingConvIdRef.current;
    if (runningId && !activeIds.has(runningId)) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      streamingMsgIdRef.current = null;
      streamingConvIdRef.current = null;
    }
  }, [conversations]);

  // 全局「重新生成最后一条助手消息」事件（由消息操作条派发）
  useEffect(() => {
    const handler = () => {
      void onRegenerateLastAssistant();
    };

    window.addEventListener('chat:regenerate-last-assistant', handler);
    return () => {
      window.removeEventListener('chat:regenerate-last-assistant', handler);
    };
  }, [onRegenerateLastAssistant]);

  // 卸载清理：中止进行中的流
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  return {
    onNew,
    onCancel,
    onRegenerateLastAssistant,
    cleanupDeletedConversation,
    /** 供 threadListAdapter 同步写入当前会话，避免闭包过期 */
    currentConvRef,
    conversationsRef,
  };
}

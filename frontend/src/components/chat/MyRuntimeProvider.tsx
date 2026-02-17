/**
 * MyRuntimeProvider — assistant-ui ExternalStoreRuntime 适配层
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

export interface MyRuntimeProviderProps {
  children: ReactNode;
  currentConversation: Conversation | null;
  onConversationChange: (conv: Conversation | null) => void;
  conversations: Conversation[];
  onUpdateConversationTitle: (conversationId: number, title: string) => void;
  onRefreshConversations: () => void;
  onDeleteConversation: (conversationId: number) => Promise<void>;
  /** 将新建会话追加到列表（不触发全量刷新） */
  onPrependConversation: (conv: Conversation) => void;
}

/* ------------------------------------------------------------------ */
/*  Provider 组件                                                       */
/* ------------------------------------------------------------------ */

export function MyRuntimeProvider({
  children,
  currentConversation,
  onConversationChange,
  conversations,
  onUpdateConversationTitle,
  onRefreshConversations,
  onDeleteConversation,
  onPrependConversation,
}: MyRuntimeProviderProps) {
  /* ---------- 消息缓存 ---------- */
  const [allMessages, setAllMessages] = useState<Record<number, Message[]>>({});
  const [isRunning, setIsRunning] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const streamingContentRef = useRef('');
  const streamingMsgIdRef = useRef<number | null>(null);
  const streamingConvIdRef = useRef<number | null>(null);

  // ★ 用 ref 持有最新值，避免回调中的闭包过期问题
  const currentConvRef = useRef(currentConversation);
  useEffect(() => {
    currentConvRef.current = currentConversation;
  }, [currentConversation]);

  const conversationsRef = useRef(conversations);
  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  /* ---------- 加载历史消息 ---------- */
  useEffect(() => {
    const id = currentConversation?.id;
    if (!id) return;
    if (allMessages[id] !== undefined) return;

    let cancelled = false;
    api.getMessages(id).then((data) => {
      if (!cancelled) {
        setAllMessages((prev) => {
          if (prev[id] && prev[id].length > 0) return prev;
          return { ...prev, [id]: data };
        });
      }
    }).catch((err) => {
      if (!cancelled) console.error('加载消息失败:', err);
    });
    return () => { cancelled = true; };
  }, [currentConversation?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- 监听 conversations 变化，清理被删除对话的缓存 ---------- */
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

    // 清理已删除对话的消息缓存
    setAllMessages((prev) => {
      const toDelete = Object.keys(prev)
        .map(Number)
        .filter((id) => !activeIds.has(id));
      if (toDelete.length === 0) return prev;
      const next = { ...prev };
      toDelete.forEach((id) => delete next[id]);
      return next;
    });
  }, [conversations]);

  /* ---------- 当前会话消息 ---------- */
  const currentMsgs: Message[] =
    currentConversation && Array.isArray(allMessages[currentConversation.id])
      ? allMessages[currentConversation.id]
      : [];

  const threadMessages: ThreadMessageLike[] = currentMsgs.map(convertMessage);

  /* ---------- 处理删除 ---------- */
  const handleDeleteConversation = useCallback(
    (conversationId: number) => {
      // 中止该对话正在进行的生成
      if (conversationId === streamingConvIdRef.current && abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
        setIsRunning(false);
        streamingMsgIdRef.current = null;
        streamingConvIdRef.current = null;
      }

      // 清理消息缓存
      setAllMessages((prev) => {
        if (!(conversationId in prev)) return prev;
        const next = { ...prev };
        delete next[conversationId];
        return next;
      });

      // 上层 useChatState 负责乐观更新列表 + 调 API
      onDeleteConversation(conversationId);
    },
    [onDeleteConversation],
  );

  /* ---------- 核心：发送新消息 ---------- */
  const onNew = useCallback(
    async (message: AppendMessage) => {
      if (message.content.length === 0 || message.content[0]?.type !== 'text') return;

      const userText = message.content[0].text;
      streamingContentRef.current = '';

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
              setIsRunning(false);
              streamingMsgIdRef.current = null;
              streamingConvIdRef.current = null;
              abortControllerRef.current = null;
              // 新建会话完成后刷新列表（确保服务端数据同步）
              if (isNewConversation) {
                onRefreshConversations();
              }
            }
          },
          (error) => {
            console.error('发送逻辑错误:', error);
            setIsRunning(false);
            streamingMsgIdRef.current = null;
            streamingConvIdRef.current = null;
            streamingContentRef.current = '';
            abortControllerRef.current = null;
          },
          abortControllerRef.current.signal,
        );
      } catch (error: any) {
        // 处理 AbortError 或网络错误
        if (error.name === 'AbortError') {
          console.log('会话流被中止');
        } else {
          console.error('会话流发生网络错误:', error);
        }
        setIsRunning(false);
        streamingMsgIdRef.current = null;
        streamingConvIdRef.current = null;
        streamingContentRef.current = '';
        abortControllerRef.current = null;
      }
    },
    // ★ 减少不必要的依赖 — 通过 ref 读取最新值
    [onConversationChange, onRefreshConversations, onUpdateConversationTitle, onPrependConversation],
  );

  /* ---------- 取消生成 ---------- */
  const onCancel = useCallback(async () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsRunning(false);
    streamingMsgIdRef.current = null;
  }, []);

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
    onDelete: (threadId) => handleDeleteConversation(Number(threadId)),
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

export { convertMessage };

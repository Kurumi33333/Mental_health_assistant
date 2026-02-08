/**
 * MyRuntimeProvider — assistant-ui ExternalStoreRuntime 适配层
 * 
 * 职责：
 *  1. 持有所有会话 (threads) 的消息状态
 *  2. 将项目已有的 api.sendMessageStream SSE 协议桥接到 assistant-ui
 *  3. 通过 ExternalStoreThreadListAdapter 暴露多会话管理能力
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
/*  类型 & 工具函数                                                      */
/* ------------------------------------------------------------------ */

/** 把后端 Message 转换成 assistant-ui 需要的 ThreadMessageLike */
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
  /** 当前选中的会话 */
  currentConversation: Conversation | null;
  /** 切换/创建会话时的回调 */
  onConversationChange: (conv: Conversation | null) => void;
  /** 会话列表（由外部 ConversationList 管理） */
  conversations: Conversation[];
  /** 本地更新某个会话的标题（不触发网络请求） */
  onUpdateConversationTitle: (conversationId: number, title: string) => void;
  /** 刷新侧边栏列表（仅新建会话后调用） */
  onRefreshConversations: () => void;
  /** 删除会话 */
  onDeleteConversation: (conversationId: number) => void;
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
}: MyRuntimeProviderProps) {
  /* ---------- 消息状态 ---------- */
  const [allMessages, setAllMessages] = useState<Record<number, Message[]>>({});
  const [isRunning, setIsRunning] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamingContentRef = useRef('');
  const streamingMsgIdRef = useRef<number | null>(null);
  const activeConvIdRef = useRef<number | null>(null);
  const needsRefreshRef = useRef(false);

  // 同步 ref
  useEffect(() => {
    activeConvIdRef.current = currentConversation?.id ?? null;
  }, [currentConversation?.id]);

  /* ---------- 加载历史消息 ---------- */
  useEffect(() => {
    const id = currentConversation?.id;
    if (!id) return;
    if (allMessages[id] !== undefined) return; // 已缓存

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
  }, [currentConversation?.id]);

  /* ---------- 当前会话的消息 ---------- */
  const currentMsgs: Message[] =
    currentConversation && Array.isArray(allMessages[currentConversation.id])
      ? allMessages[currentConversation.id]
      : [];

  /* ---------- 转换后的消息供 runtime 使用 ---------- */
  const threadMessages: ThreadMessageLike[] = currentMsgs.map(convertMessage);

  /* ---------- 核心：发送新消息 ---------- */
  const onNew = useCallback(
    async (message: AppendMessage) => {
      if (message.content.length === 0 || message.content[0]?.type !== 'text') return;

      const userText = message.content[0].text;
      streamingContentRef.current = '';

      // 如果没有当前会话，先创建
      let convId = currentConversation?.id;
      if (!convId) {
        try {
          const newConv = await api.createConversation();
          convId = newConv.id;
          onConversationChange(newConv);
          activeConvIdRef.current = convId;
          needsRefreshRef.current = true;
        } catch (err) {
          console.error('创建会话失败:', err);
          return;
        }
      }

      const cid = convId!;

      // 创建临时消息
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

      // 发起 SSE 流
      abortControllerRef.current = new AbortController();

      await api.sendMessageStream(
        { conversation_id: cid, message: userText },
        (event) => {
          if (event.event === 'conversation_id') {
            // 本地更新标题 — 不触发列表网络请求
            if (event.title) {
              onConversationChange(
                currentConversation
                  ? { ...currentConversation, title: event.title }
                  : null,
              );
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
            abortControllerRef.current = null;
            // 仅新建会话后才刷新列表
            if (needsRefreshRef.current) {
              needsRefreshRef.current = false;
              onRefreshConversations();
            }
          }
        },
        (error) => {
          console.error('发送失败:', error);
          setIsRunning(false);
          streamingMsgIdRef.current = null;
          streamingContentRef.current = '';
          abortControllerRef.current = null;
        },
        abortControllerRef.current.signal,
      );
    },
    [currentConversation, onConversationChange, onRefreshConversations, onUpdateConversationTitle],
  );

  /* ---------- 取消生成 ---------- */
  const onCancel = useCallback(async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsRunning(false);
      streamingMsgIdRef.current = null;
    }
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
    onSwitchToNewThread: () => {
      onConversationChange(null);
    },
    onSwitchToThread: (threadId) => {
      const conv = conversations.find((c) => String(c.id) === threadId);
      if (conv) onConversationChange(conv);
    },
    onDelete: (threadId) => {
      onDeleteConversation(Number(threadId));
    },
  };

  /* ---------- 创建 Runtime ---------- */
  const runtime = useExternalStoreRuntime({
    messages: threadMessages,
    isRunning,
    convertMessage: (m: ThreadMessageLike) => m, // 已预转换
    onNew,
    onCancel,
    adapters: {
      threadList: threadListAdapter,
    },
  });

  /* ---------- 清理 ---------- */
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      {children}
    </AssistantRuntimeProvider>
  );
}

/* ------------------------------------------------------------------ */
/*  导出工具函数供外部使用                                                 */
/* ------------------------------------------------------------------ */
export { convertMessage };

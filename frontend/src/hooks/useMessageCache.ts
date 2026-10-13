/**
 * useMessageCache — 多会话消息缓存管理
 *
 * 职责：
 *  1. 按需加载当前会话的历史消息
 *  2. 自动清理已被删除会话的消息缓存
 *  3. 维护每个会话的显式缓存状态（loaded/loading/error）
 *
 * 从 MyRuntimeProvider 提取，使其专注于 assistant-ui 适配。
 */
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { api } from '@/services/api';
import type { Message, Conversation } from '@/types/chat';

const MESSAGE_CACHE_DEBUG = import.meta.env.DEV;

type ConversationCacheState = {
  messages: Message[];
  loaded: boolean;
  loading: boolean;
  error: string | null;
};

type MessageMap = Record<number, Message[]>;
type MessageMapUpdater = React.SetStateAction<MessageMap>;

export interface UseMessageCacheResult {
  /** 全量消息缓存：{ [conversationId]: Message[] } */
  allMessages: Record<number, Message[]>;
  /** 会话级显式状态字典仓库 */
  conversationStates: Record<number, ConversationCacheState>;
  /** 兼容旧调用方：直接设置消息映射（内部会同步到状态字典） */
  setAllMessages: (updater: MessageMapUpdater) => void;
  /** 删除指定会话的缓存 */
  clearConversation: (convId: number) => void;
}

/**
 * @param currentConversationId - 当前选中会话 ID（null 表示新建页）
 * @param conversations         - 全量会话列表，用于检测已删除的会话
 */
export function useMessageCache(
  currentConversationId: number | null | undefined,
  conversations: Conversation[],
): UseMessageCacheResult {
  const [rawStates, setRawStates] = useState<Record<number, ConversationCacheState>>({});
  const loadingIdsRef = useRef<Set<number>>(new Set());
  // ★ 同步持有最新 rawStates，供 useEffect 读取（避免闭包过期）
  const rawStatesRef = useRef(rawStates);
  useEffect(() => { rawStatesRef.current = rawStates; });

  const activeIds = useMemo(() => new Set(conversations.map((c) => c.id)), [conversations]);

  const conversationStates = useMemo(() => {
    const next: Record<number, ConversationCacheState> = {};
    for (const [idText, state] of Object.entries(rawStates)) {
      const id = Number(idText);
      if (!activeIds.has(id)) continue;
      next[id] = state;
    }
    return next;
  }, [rawStates, activeIds]);

  const allMessages = useMemo(() => {
    const next: Record<number, Message[]> = {};
    for (const [idText, state] of Object.entries(conversationStates)) {
      next[Number(idText)] = state.messages;
    }
    return next;
  }, [conversationStates]);

  const setAllMessages = useCallback((updater: MessageMapUpdater) => {
    setRawStates((prevStates) => {
      const prevMessages: MessageMap = {};
      for (const [idText, state] of Object.entries(prevStates)) {
        prevMessages[Number(idText)] = state.messages;
      }

      const nextMessages =
        typeof updater === 'function'
          ? (updater as (prev: MessageMap) => MessageMap)(prevMessages)
          : updater;

      const nextStates: Record<number, ConversationCacheState> = { ...prevStates };

      for (const [idText, messages] of Object.entries(nextMessages)) {
        const id = Number(idText);
        const prev = nextStates[id];
        nextStates[id] = {
          messages,
          loaded: true,
          loading: false,
          error: prev?.error ?? null,
        };
      }

      for (const key of Object.keys(nextStates)) {
        const id = Number(key);
        if (!(id in nextMessages)) {
          delete nextStates[id];
        }
      }

      return nextStates;
    });
  }, []);

  /* ---- 当前会话切换时按需加载历史消息 ---- */
  /*
   * 已知行为（2026-10-09 评估后决定保留，不修）：
   * 依赖数组含 `activeIds`，而它是 `useMemo(new Set(...), [conversations])`，
   * 因此会话列表每次变动（重命名 / 置顶 / 新建 / 刷新）都会换新 identity，
   * 触发本 effect 的 cleanup（cancelled=true 并清掉 loadingIds）后重跑。
   * 若此时正有历史请求在途，就会对同一会话**多发一次** GET。
   *
   * 影响：仅多一次幂等 GET，无正确性问题（加载成功后 `loaded` 守卫会拦住后续重跑）。
   * 不修的原因：把 activeIds 挪进 ref、依赖只留 currentConversationId 虽然能消除
   * 重复请求，但会改变「会话列表晚于 currentConversationId 到达」时的加载时序，
   * 收益小于引入新竞态的风险。若日后要优化，需一并验证该时序场景。
   */
  useEffect(() => {
    const id = currentConversationId;
    if (!id) return;
    if (!activeIds.has(id)) return;
    // ★ 捕获 ref 到局部变量，避免 cleanup 中读取可能已变化的 ref
    const loadingIds = loadingIdsRef.current;
    if (loadingIds.has(id)) return;

    // ★ 读取最新状态（避免 rawStates 闭包过期导致 guard 误判）
    const latestState = rawStatesRef.current[id];
    if (latestState?.loaded) return;

    let cancelled = false;
    loadingIds.add(id);

    if (MESSAGE_CACHE_DEBUG) {
      console.debug('[useMessageCache] load start', {
        conversationId: id,
        cachedLoaded: Boolean(latestState?.loaded),
        activeConversationIds: Array.from(activeIds),
      });
    }

    api.getMessages(id)
      .then((data) => {
        if (MESSAGE_CACHE_DEBUG) {
          console.debug('[useMessageCache] load success', {
            conversationId: id,
            messageCount: data.length,
          });
        }
        if (!cancelled) {
          setRawStates((prev) => {
            const existing = prev[id]?.messages ?? [];
            // 服务端返回的历史是权威数据；同时保留本地乐观插入、服务端本次未返回的消息
            // （历史请求通常在「发送消息」之前发出，返回时自然不含刚发的新消息）。
            //
            // 这里按 ID 去重即可：临时消息 ID 已由 ChatRuntimeProvider 在收到
            // message_ids / user_message_id 事件后对齐为服务端真实 ID，因此既不会
            // 丢掉服务端历史，也不会出现「同一条消息两个气泡」。
            //
            // 旧实现是 `existing.length > 0 ? existing : data`——只要本地已有任何
            // 乐观消息就整段丢弃服务端历史，会导致「聊天记录看起来丢了」。
            const serverIds = new Set(data.map((m) => m.id));
            const optimistic = existing.filter((m) => !serverIds.has(m.id));
            return {
              ...prev,
              [id]: {
                messages: [...data, ...optimistic],
                loaded: true,
                loading: false,
                error: null,
              },
            };
          });
        }
      })
      .catch((err) => {
        if (MESSAGE_CACHE_DEBUG) {
          console.debug('[useMessageCache] load failed', {
            conversationId: id,
            error: err instanceof Error ? err.message : String(err),
          });
        }
        if (!cancelled) {
          const message = err instanceof Error ? err.message : String(err);
          console.error('加载消息失败:', err);
          setRawStates((prev) => ({
            ...prev,
            [id]: {
              messages: prev[id]?.messages ?? [],
              loaded: false,
              loading: false,
              error: message,
            },
          }));
        }
      })
      .finally(() => {
        if (MESSAGE_CACHE_DEBUG) {
          console.debug('[useMessageCache] load finalize', {
            conversationId: id,
          });
        }
        // ★ 无论成功/失败/取消，都清除 loading 标记
        loadingIds.delete(id);
      });

    return () => {
      cancelled = true;
      if (MESSAGE_CACHE_DEBUG) {
        console.debug('[useMessageCache] cleanup', {
          conversationId: id,
        });
      }
      // ★ cleanup 也必须移除标记，否则中断的加载会永久阻止该会话后续加载
      loadingIds.delete(id);
    };
  }, [activeIds, currentConversationId]);

  /* ---- 按需清理单条会话缓存（删除时调用） ---- */
  const clearConversation = useCallback((convId: number) => {
    setRawStates((prev) => {
      if (!(convId in prev)) return prev;
      const next = { ...prev };
      delete next[convId];
      return next;
    });
  }, []);

  return { allMessages, conversationStates, setAllMessages, clearConversation };
}

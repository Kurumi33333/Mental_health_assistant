/**
 * useMessageCache — 多会话消息缓存管理
 *
 * 职责：
 *  1. 按需加载当前会话的历史消息
 *  2. 自动清理已被删除会话的消息缓存
 *
 * 从 MyRuntimeProvider 提取，使其专注于 assistant-ui 适配。
 */
import { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '@/services/api';
import type { Message, Conversation } from '@/services/api';

export interface UseMessageCacheResult {
  /** 全量消息缓存：{ [conversationId]: Message[] } */
  allMessages: Record<number, Message[]>;
  /** 直接设置缓存（用于流式写入） */
  setAllMessages: React.Dispatch<React.SetStateAction<Record<number, Message[]>>>;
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
  // 原始缓存，可能含已删除会话的条目
  const [rawMessages, setAllMessages] = useState<Record<number, Message[]>>({});

  // 用 useMemo 派生出仅含当前有效会话的映射，避免在 effect 内直接 setState
  const allMessages = useMemo(() => {
    const activeIds = new Set(conversations.map((c) => c.id));
    return Object.fromEntries(
      Object.entries(rawMessages).filter(([id]) => activeIds.has(Number(id))),
    );
  }, [rawMessages, conversations]);

  /* ---- 当前会话切换时按需加载历史消息 ---- */
  useEffect(() => {
    const id = currentConversationId;
    if (!id) return;
    if (rawMessages[id] !== undefined) return; // 已有缓存，跳过

    let cancelled = false;
    api.getMessages(id)
      .then((data) => {
        if (!cancelled) {
          setAllMessages((prev) => {
            // 若在异步期间已有更新（如流式写入），保留更新值
            if (prev[id] && prev[id].length > 0) return prev;
            return { ...prev, [id]: data };
          });
        }
      })
      .catch((err) => {
        if (!cancelled) console.error('加载消息失败:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [currentConversationId]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- 按需清理单条会话缓存（删除时调用） ---- */
  const clearConversation = useCallback((convId: number) => {
    setAllMessages((prev) => {
      if (!(convId in prev)) return prev;
      const next = { ...prev };
      delete next[convId];
      return next;
    });
  }, []);

  return { allMessages, setAllMessages, clearConversation };
}

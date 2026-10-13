/**
 * useChatMessageStore — 消息缓存的最小变更原语。
 *
 * 四个操作全部只依赖 `setAllMessages`，与流式状态机无耦合，
 * 因此单独成 hook：谁需要改消息列表就取谁，不必关心 SSE。
 */
import { useCallback } from 'react';
import type { Message } from '@/types/chat';

type MessageMap = Record<number, Message[]>;
type SetAllMessages = (updater: React.SetStateAction<MessageMap>) => void;

export interface ChatMessageStore {
  /** 追加「用户消息 + 助手占位消息」一对（乐观插入）。 */
  appendMessagePair: (cid: number, userMsg: Message, assistantMsg: Message) => void;
  /** 向指定助手消息追加流式分片。 */
  appendAssistantChunk: (cid: number, msgId: number, chunk: string) => void;
  /** 把本地临时消息 ID 对齐为服务端真实 ID。 */
  remapMessageId: (cid: number, fromId: number, toId: number) => void;
  /** 改写指定消息的状态（可附带字段补丁）。 */
  setAssistantStatus: (
    cid: number,
    msgId: number,
    status: Message['status'],
    patch?: Partial<Message>,
  ) => void;
}

export function useChatMessageStore(setAllMessages: SetAllMessages): ChatMessageStore {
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

  /**
   * 把本地临时消息 ID 对齐为服务端真实 ID。
   *
   * 背景：发送消息时前端会先乐观插入一对「临时消息」（ID 取 Date.now()），
   * 若此时该会话的历史消息尚未加载完，历史请求返回后就需要把服务端历史
   * 与这对临时消息合并。只有 ID 对齐后，「按 ID 去重」的合并才成立——
   * 否则临时 ID 与真实 ID 不同，合并必然产生重复气泡。
   */
  const remapMessageId = useCallback((cid: number, fromId: number, toId: number) => {
    if (fromId === toId) return;
    setAllMessages((prev) => {
      const msgs = prev[cid];
      if (!msgs) return prev;
      const idx = msgs.findIndex((m) => m.id === fromId);
      if (idx === -1) return prev;

      const next = [...msgs];
      // 真实 ID 已在缓存中（例如历史已加载过），直接丢弃临时副本，避免重复
      if (next.some((m) => m.id === toId)) {
        next.splice(idx, 1);
        return { ...prev, [cid]: next };
      }

      next[idx] = { ...next[idx], id: toId };
      return { ...prev, [cid]: next };
    });
  }, [setAllMessages]);

  const setAssistantStatus = useCallback(
    (cid: number, msgId: number, status: Message['status'], patch?: Partial<Message>) => {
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

  return { appendMessagePair, appendAssistantChunk, remapMessageId, setAssistantStatus };
}

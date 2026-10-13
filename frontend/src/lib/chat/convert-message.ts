/**
 * 后端 `Message` → assistant-ui `ThreadMessageLike` 的纯转换。
 *
 * 从 ChatRuntimeProvider 抽出，便于单测与复用；不含任何 React 依赖。
 */
import type { ThreadMessageLike } from '@assistant-ui/react';
import type { Message } from '@/types/chat';

export const convertMessage = (msg: Message): ThreadMessageLike => {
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

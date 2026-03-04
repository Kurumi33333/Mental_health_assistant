/**
 * 聊天相关类型定义
 */

export interface Conversation {
  id: number;
  user_id: number;
  title: string | null;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: number;
  conversation_id: number;
  sender: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface SendMessageRequest {
  conversation_id?: number;
  message: string;
}

export type StreamEventType =
  | 'message'
  | 'message_end'
  | 'error'
  | 'conversation_id'
  | 'title'
  | 'workflow_started'
  | 'node_started'
  | 'node_finished'
  | 'workflow_finished';

export interface StreamMessageEvent {
  event: StreamEventType;
  conversation_id?: number;
  title?: string;
  answer?: string;
  message?: string;
}

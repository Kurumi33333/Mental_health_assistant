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

export type MessageStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'interrupted'
  | 'error';

export interface Message {
  id: number;
  conversation_id: number;
  sender: 'user' | 'assistant';
  content: string;
  status: MessageStatus;
  created_at: string;
  updated_at?: string;
}

export interface SendMessageRequest {
  conversation_id?: number;
  message: string;
}

export interface StopMessageResponse {
  result: string;
}

export interface SuggestedQuestionsResponse {
  result: string;
  data: string[];
}

export type StreamEventType =
  | 'message'
  | 'message_end'
  | 'message_ids'
  | 'error'
  | 'db_error'
  | 'conversation_id'
  | 'conversation_title'
  | 'title'
  | 'workflow_started'
  | 'node_started'
  | 'node_finished'
  | 'workflow_finished';

export interface UsageMetadata {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
  latency?: number;
  total_price?: string;
  currency?: string;
}

export interface RetrieverResource {
  dataset_name?: string;
  document_name?: string;
  score?: number;
  content?: string;
}

export interface StreamMetadata {
  usage?: UsageMetadata;
  retriever_resources?: RetrieverResource[];
}

export interface StreamMessageEvent {
  event: StreamEventType;
  task_id?: string;
  /** Dify 侧的消息 ID（用于拉取建议问题），注意不是本地 DB 的消息 ID */
  message_id?: string;
  conversation_id?: number;
  title?: string;
  answer?: string;
  message?: string;
  metadata?: StreamMetadata;
  /** 本地 DB 中用户消息的自增 ID（随 conversation_id 事件一起下发） */
  user_message_id?: number;
  /** 本地 DB 中助手消息的自增 ID（随 message_ids 事件下发） */
  assistant_message_id?: number;
}

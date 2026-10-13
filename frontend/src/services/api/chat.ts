/** 会话与消息域端点（含 SSE 流式发送）。 */
import { extractErrorMessage } from '@/lib/api-error';
import type {
  Conversation,
  Message,
  SendMessageRequest,
  StreamMessageEvent,
  StopMessageResponse,
  SuggestedQuestionsResponse,
} from '@/types/chat';
import { http, DEMO_MODE } from './client';

export const chatApi = {
  // ---------- 会话管理 ----------

  async createConversation(): Promise<Conversation> {
    return http.request('/chat/conversations', {
      method: 'POST', body: {}, errorMsg: '创建会话失败',
    });
  },

  async getConversations(): Promise<Conversation[]> {
    return http.request('/chat/conversations', { errorMsg: '获取会话列表失败' });
  },

  async updateConversation(conversationId: number, title: string): Promise<Conversation> {
    return http.request(`/chat/conversations/${conversationId}`, {
      method: 'PATCH', body: { title }, errorMsg: '更新会话失败',
    });
  },

  async deleteConversation(conversationId: number): Promise<void> {
    return http.request(`/chat/conversations/${conversationId}`, {
      method: 'DELETE', errorMsg: '删除会话失败',
    });
  },

  // ---------- 消息 ----------

  /**
   * 流式发送消息。SSE 解析带跨 chunk 缓冲，防止拆包导致数据丢失。
   * `AbortError` 一律静默返回（用户主动停止是正常路径，不是错误）。
   */
  async sendMessageStream(
    data: SendMessageRequest,
    onMessage: (event: StreamMessageEvent) => void,
    onError?: (error: string) => void,
    signal?: AbortSignal
  ): Promise<void> {
    if (DEMO_MODE) {
      const { demoSendMessageStream } = await import('@/services/demo-api');
      return demoSendMessageStream(data, onMessage, signal);
    }

    let response: Response;

    try {
      response = await fetch(`${http.baseUrl}/chat/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...http.getAuthHeader(),
        },
        body: JSON.stringify(data),
        signal,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      throw error;
    }

    if (!response.ok) {
      const errorMessage = await extractErrorMessage(response, '发送消息失败');
      throw new Error(errorMessage);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) {
      throw new Error('无法读取响应流');
    }

    let buffer = '';

    /** 单行 SSE 数据的统一分发（错误走 onError，其余走 onMessage）。 */
    const dispatchLine = (line: string, source: 'line' | 'buffer') => {
      try {
        const data = JSON.parse(line.slice(6));
        if (data.event === 'error') {
          onError?.(data.message || '未知错误');
        } else {
          onMessage(data);
        }
      } catch (e) {
        console.warn(`[SSE] JSON parse failed for ${source}:`, line, e);
      }
    };

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;
          dispatchLine(trimmed, 'line');
        }
      }

      // 流结束后刷新解码器：stream 模式会缓冲不完整的多字节序列，
      // 不调用 decode() 收尾会丢掉末尾正好被切断的字符。
      buffer += decoder.decode();

      // 处理最后可能残留的完整行
      const tail = buffer.trim();
      if (tail.startsWith('data: ')) {
        dispatchLine(tail, 'buffer');
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      throw error;
    } finally {
      reader.releaseLock();
    }
  },

  async sendMessage(data: SendMessageRequest): Promise<Message> {
    return http.request('/chat/messages/blocking', {
      method: 'POST', body: data, errorMsg: '发送消息失败',
    });
  },

  async getMessages(conversationId: number): Promise<Message[]> {
    return http.request(`/chat/conversations/${conversationId}/messages`, {
      errorMsg: '获取消息列表失败',
    });
  },

  async stopMessageGeneration(taskId: string): Promise<StopMessageResponse> {
    return http.request(`/chat/messages/${taskId}/stop`, {
      method: 'POST',
      errorMsg: '停止生成失败',
    });
  },

  async getSuggestedQuestions(messageId: string): Promise<SuggestedQuestionsResponse> {
    return http.request(`/chat/messages/${messageId}/suggested`, {
      errorMsg: '获取建议问题失败',
    });
  },
};

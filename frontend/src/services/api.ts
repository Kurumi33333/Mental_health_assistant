const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

import { validateResponse, extractErrorMessage } from '@/lib/api-error';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
}

export interface User {
  id: number;
  email: string;
  name: string;
  is_active: boolean;
  created_at: string;
}

export interface Conversation {
  id: number;
  user_id: number;
  title: string;
  dify_conversation_id: string | null;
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

export interface StreamMessageEvent {
  event: string;
  conversation_id?: number;
  title?: string;
  answer?: string;
  message?: string;
}

// ============== 量表相关类型 ==============

export interface AssessmentOption {
  value: number;
  label: string;
}

export interface AssessmentQuestion {
  id: number;
  template_id: number;
  question_number: number;
  question_text: string;
  options: AssessmentOption[];
  created_at: string;
}

export interface AssessmentTemplate {
  id: number;
  name: string;
  description: string;
  category: string;
  total_questions: number;
  is_active: boolean;
  created_at: string;
}

export interface AssessmentTemplateDetail extends AssessmentTemplate {
  questions: AssessmentQuestion[];
  scoring_rules?: any;
  interpretation_rules?: any;
}

export interface UserAnswer {
  question_id: number;
  answer_value: number;
}

export interface AssessmentSubmit {
  template_id: number;
  answers: UserAnswer[];
}

export interface AssessmentResult {
  id: number;
  user_id: number;
  template_id: number;
  template_name: string;
  category?: string;
  total_score: number;
  result_level: string;
  interpretation: string;
  recommendations: string[];
  completed_at: string;
}

export interface AssessmentResultDetail extends AssessmentResult {
  answers: Array<{
    question_id: number;
    question_number: number;
    question_text: string;
    answer_value: number;
    answer_label: string;
  }>;
}

export interface AssessmentHistory {
  id: number;
  template_id: number;
  template_name: string;
  category: string | null;
  total_score: number;
  result_level: string | null;
  completed_at: string;
}

export interface AssessmentStatistics {
  total_assessments: number;
  by_category: Record<string, number>;
  latest_results: Array<{
    template_name: string;
    total_score: number;
    result_level: string;
    completed_at: string;
  }>;
}

// ============== 数据分析类型 ==============

export interface StatisticsOverview {
  total_count: number;
  average_score: number;
  latest_score: number | null;
  latest_date: string | null;
  frequency_per_week: number;
}

export interface TrendDataPoint {
  date: string;
  score: number;
  level: string | null;
  template_name: string;
  category: string | null;
}

export interface LevelDistribution {
  level: string;
  count: number;
  percentage: number;
}

export interface CategoryComparison {
  category: string;
  template_name: string;
  average_score: number;
  count: number;
  latest_score: number | null;
}

export interface AnalyticsData {
  overview: StatisticsOverview;
  trend_data: TrendDataPoint[];
  level_distribution: LevelDistribution[];
  category_comparison: CategoryComparison[];
}

class ApiClient {
  private getAuthHeader(): Record<string, string> {
    const token = localStorage.getItem('token');
    if (token) {
      return { Authorization: `Bearer ${token}` };
    }
    return {};
  }

  async login(data: LoginRequest): Promise<AuthResponse> {
    // 使用 OAuth2 标准的表单格式（username + password）
    const formData = new URLSearchParams();
    formData.append('username', data.email);  // username 字段传递 email
    formData.append('password', data.password);

    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData,
    });

    return validateResponse<AuthResponse>(response, '登录失败');
  }

  async register(data: RegisterRequest): Promise<User> {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    return validateResponse<User>(response, '注册失败');
  }

  async getCurrentUser(): Promise<User> {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      method: 'GET',
      headers: this.getAuthHeader(),
    });

    return validateResponse<User>(response, '无法获取用户信息');
  }

  // 更新用户资料
  async updateProfile(data: { name?: string }): Promise<User> {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeader(),
      },
      body: JSON.stringify(data),
    });

    return validateResponse<User>(response, '更新资料失败');
  }

  // 修改密码
  async changePassword(data: { old_password: string; new_password: string }): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeader(),
      },
      body: JSON.stringify(data),
    });

    await validateResponse<void>(response, '修改密码失败');
  }

  async createConversation(): Promise<Conversation> {
    const response = await fetch(`${API_BASE_URL}/chat/conversations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeader(),
      },
      body: JSON.stringify({}),
    });

    return validateResponse<Conversation>(response, '创建会话失败');
  }

  async getConversations(): Promise<Conversation[]> {
    const response = await fetch(`${API_BASE_URL}/chat/conversations`, {
      headers: {
        ...this.getAuthHeader(),
      },
    });

    return validateResponse<Conversation[]>(response, '获取会话列表失败');
  }

  async updateConversation(conversationId: number, title: string): Promise<Conversation> {
    const response = await fetch(`${API_BASE_URL}/chat/conversations/${conversationId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeader(),
      },
      body: JSON.stringify({ title }),
    });

    return validateResponse<Conversation>(response, '更新会话失败');
  }

  async deleteConversation(conversationId: number): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/chat/conversations/${conversationId}`, {
      method: 'DELETE',
      headers: {
        ...this.getAuthHeader(),
      },
    });

    await validateResponse<void>(response, '删除会话失败');
  }

  async sendMessageStream(
    data: SendMessageRequest,
    onMessage: (event: StreamMessageEvent) => void,
    onError?: (error: string) => void,
    signal?: AbortSignal
  ): Promise<void> {
    let response: Response;
    
    try {
      response = await fetch(`${API_BASE_URL}/chat/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeader(),
        },
        body: JSON.stringify(data),
        signal,
      });
    } catch (error) {
      // 处理请求被中断的情况
      if (error instanceof DOMException && error.name === 'AbortError') {
        // 用户主动取消，静默处理
        return;
      }
      throw error;
    }

    if (!response.ok) {
      const errorMessage = await extractErrorMessage(response, '发送消息失败');
      throw new Error(errorMessage);
    }

    // 处理 SSE 流（带跨 chunk 缓冲，防止拆包导致数据丢失）
    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) {
      throw new Error('无法读取响应流');
    }

    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // 按完整行拆分，最后一段可能是不完整行 → 留在 buffer 中
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;

          try {
            const data = JSON.parse(trimmed.slice(6));
            if (data.event === 'error') {
              onError?.(data.message || '未知错误');
            } else {
              onMessage(data);
            }
          } catch {
            // 单行 JSON 损坏则跳过
          }
        }
      }

      // 处理最后可能残留的完整行
      if (buffer.trim().startsWith('data: ')) {
        try {
          const data = JSON.parse(buffer.trim().slice(6));
          if (data.event === 'error') {
            onError?.(data.message || '未知错误');
          } else {
            onMessage(data);
          }
        } catch {
          // ignore
        }
      }
    } catch (error) {
      // 处理读取流时被中断的情况
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      throw error;
    } finally {
      reader.releaseLock();
    }
  }

  async sendMessage(data: SendMessageRequest): Promise<Message> {
    // 使用阻塞式接口（兼容旧版）
    const response = await fetch(`${API_BASE_URL}/chat/messages/blocking`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeader(),
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || '发送消息失败');
    }

    return response.json();
  }

  async getMessages(conversationId: number): Promise<Message[]> {
    const response = await fetch(
      `${API_BASE_URL}/chat/conversations/${conversationId}/messages`,
      {
        headers: {
          ...this.getAuthHeader(),
        },
      }
    );

    if (!response.ok) {
      throw new Error('获取消息列表失败');
    }

    return response.json();
  }

  // ============== 量表相关 API ==============

  async getAssessmentTemplates(category?: string): Promise<AssessmentTemplate[]> {
    const params = new URLSearchParams();
    if (category) {
      params.append('category', category);
    }

    const url = `${API_BASE_URL}/assessments/templates${params.toString() ? `?${params}` : ''}`;
    const response = await fetch(url, {
      headers: {
        ...this.getAuthHeader(),
      },
    });

    if (!response.ok) {
      throw new Error('获取量表列表失败');
    }

    return response.json();
  }

  async getAssessmentTemplateDetail(templateId: number): Promise<AssessmentTemplateDetail> {
    const response = await fetch(
      `${API_BASE_URL}/assessments/templates/${templateId}`,
      {
        headers: {
          ...this.getAuthHeader(),
        },
      }
    );

    if (!response.ok) {
      throw new Error('获取量表详情失败');
    }

    return response.json();
  }

  async submitAssessment(data: AssessmentSubmit): Promise<AssessmentResult> {
    const response = await fetch(`${API_BASE_URL}/assessments/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeader(),
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || '提交测评失败');
    }

    return response.json();
  }

  async getAssessmentResults(
    templateId?: number,
    limit: number = 10,
    offset: number = 0
  ): Promise<AssessmentHistory[]> {
    const params = new URLSearchParams();
    if (templateId) {
      params.append('template_id', templateId.toString());
    }
    params.append('limit', limit.toString());
    params.append('offset', offset.toString());

    const response = await fetch(
      `${API_BASE_URL}/assessments/results?${params}`,
      {
        headers: {
          ...this.getAuthHeader(),
        },
      }
    );

    if (!response.ok) {
      throw new Error('获取测评历史失败');
    }

    return response.json();
  }

  async getAssessmentResultDetail(resultId: number): Promise<AssessmentResultDetail> {
    const response = await fetch(
      `${API_BASE_URL}/assessments/results/${resultId}`,
      {
        headers: {
          ...this.getAuthHeader(),
        },
      }
    );

    if (!response.ok) {
      throw new Error('获取测评详情失败');
    }

    return response.json();
  }

  async getAssessmentStatistics(): Promise<AssessmentStatistics> {
    const response = await fetch(
      `${API_BASE_URL}/assessments/statistics`,
      {
        headers: {
          ...this.getAuthHeader(),
        },
      }
    );

    if (!response.ok) {
      throw new Error('获取测评统计失败');
    }

    return response.json();
  }

  async getAnalyticsData(days: number = 0, category?: string): Promise<AnalyticsData> {
    const params = new URLSearchParams();
    params.append('days', days.toString());
    if (category) {
      params.append('category', category);
    }

    const response = await fetch(
      `${API_BASE_URL}/assessments/analytics?${params}`,
      {
        headers: {
          ...this.getAuthHeader(),
        },
      }
    );

    if (!response.ok) {
      throw new Error('获取分析数据失败');
    }

    return response.json();
  }
}

export const api = new ApiClient();

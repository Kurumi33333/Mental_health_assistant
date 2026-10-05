const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

import { validateResponse, extractErrorMessage } from '@/lib/api-error';
import { DEMO_AUTH_RESPONSE, demoRequest, demoSendMessageStream } from '@/services/demo-api';

// 类型定义已拆分到 @/types，此处 re-export 以保持向后兼容
export type {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  User,
} from '@/types/auth';

export type {
  MoodCheckinBase,
  MoodCheckinCreate,
  MoodCheckin,
  MoodTrendDataPoint,
  MoodStatisticsOverview,
  MoodAnalyticsResponse,
  TeacherMoodHeatmapResponse,
} from '@/types/mood';

export type {
  Conversation,
  Message,
  SendMessageRequest,
  StreamEventType,
  StreamMessageEvent,
  StopMessageResponse,
  SuggestedQuestionsResponse,
} from '@/types/chat';

export type {
  AssessmentOption,
  AssessmentQuestion,
  AssessmentTemplate,
  ScoringLevel,
  ScoringRules,
  InterpretationEntry,
  InterpretationRules,
  AssessmentTemplateDetail,
  UserAnswer,
  AssessmentSubmit,
  AssessmentResult,
  AssessmentResultDetail,
  AssessmentHistory,
  AssessmentStatistics,
} from '@/types/assessment';

export type {
  StatisticsOverview,
  TrendDataPoint,
  UnifiedTrendDataPoint,
  UnifiedTrendMeta,
  LevelDistribution,
  CategoryComparison,
  AnalyticsData,
} from '@/types/analytics';

export type {
  TeacherScopeItem,
  UserListItem,
  UserPermissionUpdatePayload,
  UserPermissionUpdateResponse,
  StudentRiskRecord,
  DepartmentSummary,
  CampusOverviewData,
  TeacherOverviewData,
  AuditLogItem,
} from '@/types/rbac';

// 导入供 ApiClient 方法签名使用
import type { LoginRequest, RegisterRequest, AuthResponse, User } from '@/types/auth';
import type {
  MoodCheckinCreate,
  MoodCheckin,
  MoodAnalyticsResponse,
  TeacherMoodHeatmapResponse,
} from '@/types/mood';
import type {
  Conversation,
  Message,
  SendMessageRequest,
  StreamMessageEvent,
  StopMessageResponse,
  SuggestedQuestionsResponse,
} from '@/types/chat';
import type {
  AssessmentTemplate,
  AssessmentTemplateDetail,
  AssessmentSubmit,
  AssessmentResult,
  AssessmentHistory,
  AssessmentResultDetail,
  AssessmentStatistics,
} from '@/types/assessment';
import type { AnalyticsData } from '@/types/analytics';
import type {
  UserListItem,
  UserPermissionUpdatePayload,
  UserPermissionUpdateResponse,
  CampusOverviewData,
  TeacherOverviewData,
  AuditLogItem,
} from '@/types/rbac';

class ApiClient {
  private baseUrl = API_BASE_URL;

  private getAuthHeader(): Record<string, string> {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  /**
   * 通用请求方法  所有非流式 API 调用的统一入口
   */
  private async request<T>(
    path: string,
    options: {
      method?: string;
      body?: unknown;
      params?: Record<string, string | number | undefined>;
      errorMsg?: string;
      auth?: boolean;
    } = {}
  ): Promise<T> {
    const { method = 'GET', body, params, errorMsg = '请求失败', auth = true } = options;
    if (DEMO_MODE) {
      return demoRequest<T>(path, { method, body, params });
    }

    const headers: Record<string, string> = auth ? this.getAuthHeader() : {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    let url = `${this.baseUrl}${path}`;
    if (params) {
      const searchParams = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) searchParams.append(key, String(value));
      }
      const qs = searchParams.toString();
      if (qs) url += `?${qs}`;
    }

    const response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return validateResponse<T>(response, errorMsg);
  }

  // ============== 认证相关 ==============

  async login(data: LoginRequest): Promise<AuthResponse> {
    if (DEMO_MODE) return DEMO_AUTH_RESPONSE;

    // OAuth2 标准的表单格式（特殊：非 JSON）
    const formData = new URLSearchParams();
    formData.append('username', data.email);
    formData.append('password', data.password);

    const response = await fetch(`${this.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData,
    });
    return validateResponse<AuthResponse>(response, '登录失败');
  }

  async register(data: RegisterRequest): Promise<User> {
    return this.request('/auth/register', {
      method: 'POST', body: data, errorMsg: '注册失败', auth: false,
    });
  }

  async getCurrentUser(): Promise<User> {
    return this.request('/auth/me', { errorMsg: '无法获取用户信息' });
  }

  async updateProfile(data: { name?: string }): Promise<User> {
    return this.request('/auth/me', {
      method: 'PATCH', body: data, errorMsg: '更新资料失败',
    });
  }

  async changePassword(data: { old_password: string; new_password: string }): Promise<void> {
    return this.request('/auth/change-password', {
      method: 'POST', body: data, errorMsg: '修改密码失败',
    });
  }

  // ============== 会话管理 ==============

  async createConversation(): Promise<Conversation> {
    return this.request('/chat/conversations', {
      method: 'POST', body: {}, errorMsg: '创建会话失败',
    });
  }

  async getConversations(): Promise<Conversation[]> {
    return this.request('/chat/conversations', { errorMsg: '获取会话列表失败' });
  }

  async updateConversation(conversationId: number, title: string): Promise<Conversation> {
    return this.request(`/chat/conversations/${conversationId}`, {
      method: 'PATCH', body: { title }, errorMsg: '更新会话失败',
    });
  }

  async deleteConversation(conversationId: number): Promise<void> {
    return this.request(`/chat/conversations/${conversationId}`, {
      method: 'DELETE', errorMsg: '删除会话失败',
    });
  }

  // ============== 消息 ==============

  async sendMessageStream(
    data: SendMessageRequest,
    onMessage: (event: StreamMessageEvent) => void,
    onError?: (error: string) => void,
    signal?: AbortSignal
  ): Promise<void> {
    if (DEMO_MODE) {
      return demoSendMessageStream(data, onMessage, signal);
    }

    let response: Response;

    try {
      response = await fetch(`${this.baseUrl}/chat/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeader(),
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
          } catch (e) {
            console.warn('[SSE] JSON parse failed for line:', trimmed, e);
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
        } catch (e) {
          console.warn('[SSE] JSON parse failed for buffer:', buffer, e);
        }
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      throw error;
    } finally {
      reader.releaseLock();
    }
  }

  async sendMessage(data: SendMessageRequest): Promise<Message> {
    return this.request('/chat/messages/blocking', {
      method: 'POST', body: data, errorMsg: '发送消息失败',
    });
  }

  async getMessages(conversationId: number): Promise<Message[]> {
    return this.request(`/chat/conversations/${conversationId}/messages`, {
      errorMsg: '获取消息列表失败',
    });
  }

  async stopMessageGeneration(taskId: string): Promise<StopMessageResponse> {
    return this.request(`/chat/messages/${taskId}/stop`, {
      method: 'POST',
      errorMsg: '停止生成失败',
    });
  }

  async getSuggestedQuestions(messageId: string): Promise<SuggestedQuestionsResponse> {
    return this.request(`/chat/messages/${messageId}/suggested`, {
      errorMsg: '获取建议问题失败',
    });
  }

  // ============== 量表相关 ==============

  async getAssessmentTemplates(category?: string, track?: string): Promise<AssessmentTemplate[]> {
    return this.request('/assessments/templates', {
      params: { category, track },
      errorMsg: '获取量表列表失败',
    });
  }

  async getAssessmentTemplateDetail(templateId: number): Promise<AssessmentTemplateDetail> {
    return this.request(`/assessments/templates/${templateId}`, {
      errorMsg: '获取量表详情失败',
    });
  }

  async submitAssessment(data: AssessmentSubmit): Promise<AssessmentResult> {
    return this.request('/assessments/submit', {
      method: 'POST', body: data, errorMsg: '提交测评失败',
    });
  }

  async getAssessmentResults(
    templateId?: number,
    limit: number = 10,
    offset: number = 0
  ): Promise<AssessmentHistory[]> {
    return this.request('/assessments/results', {
      params: {
        template_id: templateId !== undefined ? templateId : undefined,
        limit,
        offset,
      },
      errorMsg: '获取测评历史失败',
    });
  }

  async getAssessmentResultDetail(resultId: number): Promise<AssessmentResultDetail> {
    return this.request(`/assessments/results/${resultId}`, {
      errorMsg: '获取测评详情失败',
    });
  }

  async getAssessmentStatistics(): Promise<AssessmentStatistics> {
    return this.request('/assessments/statistics', {
      errorMsg: '获取测评统计失败',
    });
  }

  async getAnalyticsData(days: number = 0, category?: string): Promise<AnalyticsData> {
    return this.request('/assessments/analytics', {
      params: { days, category },
      errorMsg: '获取分析数据失败',
    });
  }

  // ============== 情绪打卡 ==============

  async upsertMoodCheckin(data: MoodCheckinCreate): Promise<MoodCheckin> {
    return this.request('/mood/checkins', {
      method: 'POST',
      body: data,
      errorMsg: '提交情绪打卡失败',
    });
  }

  async getMoodCheckins(params?: {
    start_date?: string;
    end_date?: string;
    limit?: number;
    offset?: number;
  }): Promise<MoodCheckin[]> {
    return this.request('/mood/checkins', {
      params,
      errorMsg: '获取情绪打卡列表失败',
    });
  }

  async getMoodTrend(days: number = 30): Promise<MoodAnalyticsResponse> {
    return this.request('/mood/trend', {
      params: { days },
      errorMsg: '获取情绪趋势失败',
    });
  }

  async getTeacherMoodHeatmap(params?: {
    days?: number;
    department?: string;
    grade?: string;
    class_name?: string;
  }): Promise<TeacherMoodHeatmapResponse> {
    return this.request('/mood/teacher/heatmap', {
      params,
      errorMsg: '获取班级情绪热力图失败',
    });
  }

  // ============== 管理员与教师权限 ==============

  async getAdminUsers(params?: {
    role?: string;
    department?: string;
    grade?: string;
    class_name?: string;
  }): Promise<UserListItem[]> {
    return this.request('/admin/users', {
      params,
      errorMsg: '获取用户列表失败',
    });
  }

  async updateUserPermission(userId: number, payload: UserPermissionUpdatePayload): Promise<UserPermissionUpdateResponse> {
    return this.request(`/admin/users/${userId}/permissions`, {
      method: 'PATCH',
      body: payload,
      errorMsg: '更新用户权限失败',
    });
  }

  async getCampusOverview(params?: {
    department?: string;
    grade?: string;
    class_name?: string;
    days?: number;
    detail_level?: 'aggregate' | 'masked' | 'identified';
  }): Promise<CampusOverviewData> {
    return this.request('/admin/overview', {
      params,
      errorMsg: '获取管理员总览失败',
    });
  }

  async getAuditLogs(params?: { limit?: number; offset?: number }): Promise<AuditLogItem[]> {
    return this.request('/admin/audit-logs', {
      params,
      errorMsg: '获取审计日志失败',
    });
  }

  async getTeacherOverview(detail_level: 'aggregate' | 'masked' = 'aggregate'): Promise<TeacherOverviewData> {
    return this.request('/teacher/overview', {
      params: { detail_level },
      errorMsg: '获取教师总览失败',
    });
  }
}

export const api = new ApiClient();

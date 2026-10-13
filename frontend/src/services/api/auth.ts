/** 认证域端点。 */
import { validateResponse } from '@/lib/api-error';
import type { LoginRequest, RegisterRequest, AuthResponse, User } from '@/types/auth';
import { http, DEMO_MODE } from './client';

export const authApi = {
  async login(data: LoginRequest): Promise<AuthResponse> {
    if (DEMO_MODE) {
      const { DEMO_AUTH_RESPONSE } = await import('@/services/demo-api');
      return DEMO_AUTH_RESPONSE;
    }

    // OAuth2 标准的表单格式（特殊：非 JSON）
    const formData = new URLSearchParams();
    formData.append('username', data.email);
    formData.append('password', data.password);

    const response = await fetch(`${http.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData,
    });
    return validateResponse<AuthResponse>(response, '登录失败');
  },

  async register(data: RegisterRequest): Promise<User> {
    return http.request('/auth/register', {
      method: 'POST', body: data, errorMsg: '注册失败', auth: false,
    });
  },

  async getCurrentUser(): Promise<User> {
    return http.request('/auth/me', { errorMsg: '无法获取用户信息' });
  },

  async updateProfile(data: { name?: string }): Promise<User> {
    return http.request('/auth/me', {
      method: 'PATCH', body: data, errorMsg: '更新资料失败',
    });
  },

  async changePassword(data: { old_password: string; new_password: string }): Promise<void> {
    return http.request('/auth/change-password', {
      method: 'POST', body: data, errorMsg: '修改密码失败',
    });
  },
};

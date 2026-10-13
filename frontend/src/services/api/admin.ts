/** 管理员与教师权限域端点。 */
import type {
  UserListItem,
  UserPermissionUpdatePayload,
  UserPermissionUpdateResponse,
  CampusOverviewData,
  TeacherOverviewData,
  AuditLogItem,
} from '@/types/rbac';
import { http } from './client';

export const adminApi = {
  async getAdminUsers(params?: {
    role?: string;
    department?: string;
    grade?: string;
    class_name?: string;
  }): Promise<UserListItem[]> {
    return http.request('/admin/users', {
      params,
      errorMsg: '获取用户列表失败',
    });
  },

  async updateUserPermission(
    userId: number,
    payload: UserPermissionUpdatePayload
  ): Promise<UserPermissionUpdateResponse> {
    return http.request(`/admin/users/${userId}/permissions`, {
      method: 'PATCH',
      body: payload,
      errorMsg: '更新用户权限失败',
    });
  },

  async getCampusOverview(params?: {
    department?: string;
    grade?: string;
    class_name?: string;
    days?: number;
    detail_level?: 'aggregate' | 'masked' | 'identified';
  }): Promise<CampusOverviewData> {
    return http.request('/admin/overview', {
      params,
      errorMsg: '获取管理员总览失败',
    });
  },

  async getAuditLogs(params?: { limit?: number; offset?: number }): Promise<AuditLogItem[]> {
    return http.request('/admin/audit-logs', {
      params,
      errorMsg: '获取审计日志失败',
    });
  },

  async getTeacherOverview(
    detail_level: 'aggregate' | 'masked' = 'aggregate'
  ): Promise<TeacherOverviewData> {
    return http.request('/teacher/overview', {
      params: { detail_level },
      errorMsg: '获取教师总览失败',
    });
  },
};

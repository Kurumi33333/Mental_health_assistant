/**
 * 认证相关类型定义
 */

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
  name: string | null;
  role: 'student' | 'teacher' | 'admin';
  department: string | null;
  grade: string | null;
  class_name: string | null;
  is_active: boolean;
  account_status: 'active' | 'disabled' | 'pending';
  must_reset_password: boolean;
  created_at: string;
}

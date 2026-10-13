/**
 * HTTP 传输层 —— 各业务域模块共用的底座。
 *
 * 职责边界（刻意收窄）：
 *  - 只管「基址 / 鉴权头 / 请求构造 / 响应校验」
 *  - 不含任何业务端点（端点按域拆在 `./<domain>.ts`）
 *  - 不做类型 re-export（类型正典在 `@/types/*`）
 */
import { validateResponse } from '@/lib/api-error';

/**
 * API 基址。默认值与 `frontend/.env` 的 `VITE_API_BASE_URL=/api/v1` 保持一致
 * （相对路径，开发期经 Vite 代理到后端）。
 * ⚠️ 不要在这里写绝对地址兜底：本机 8000 端口是另一个项目的后端，写死会静默连错。
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

/**
 * 演示模式开关。构建期被 Vite 静态替换为字面量 `false`，
 * 因此所有 `if (DEMO_MODE)` 分支（含其中的动态 import）在正常构建中会被整体摇掉。
 */
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

export interface HttpRequestOptions {
  method?: string;
  body?: unknown;
  params?: Record<string, string | number | undefined>;
  errorMsg?: string;
  auth?: boolean;
}

export class HttpClient {
  readonly baseUrl = API_BASE_URL;

  /** 从 localStorage 取 JWT，组装 Authorization 头。 */
  getAuthHeader(): Record<string, string> {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  /** 通用请求方法：所有非流式 API 调用的统一入口。 */
  async request<T>(path: string, options: HttpRequestOptions = {}): Promise<T> {
    const { method = 'GET', body, params, errorMsg = '请求失败', auth = true } = options;

    if (DEMO_MODE) {
      // 条件动态导入：生产代码不在模块层依赖演示数据（见 DEMO_MODE 说明）。
      const { demoRequest } = await import('@/services/demo-api');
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
}

/** 全局唯一传输层实例，由各业务域模块共用。 */
export const http = new HttpClient();

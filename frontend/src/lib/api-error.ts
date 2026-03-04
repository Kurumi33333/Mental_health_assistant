/**
 * API 错误处理工具库
 * 消除重复的错误处理代码
 */

/** Pydantic 验证错误单项结构 */
export interface ValidationErrorDetail {
  loc?: (string | number)[];
  msg?: string;
  type?: string;
}

export interface ApiErrorResponse {
  detail?: string | ValidationErrorDetail[];
  message?: string;
}

/**
 * 从响应中提取错误信息
 * @param response - fetch 响应对象
 * @param defaultMessage - 默认错误信息
 * @returns 处理后的错误信息
 */
export async function extractErrorMessage(
  response: Response,
  defaultMessage: string = '请求失败'
): Promise<string> {
  try {
    const errorData: ApiErrorResponse = await response.json();

    // 处理 Pydantic 验证错误数组
    if (Array.isArray(errorData.detail)) {
      return errorData.detail
        .map((err: ValidationErrorDetail) => `${err.loc?.join('.') || '验证'}: ${err.msg ?? err}`)
        .join('; ');
    }

    // 处理单个错误信息
    if (typeof errorData.detail === 'string') {
      return errorData.detail;
    }

    if (typeof errorData.message === 'string') {
      return errorData.message;
    }

    return defaultMessage;
  } catch {
    return defaultMessage;
  }
}

/**
 * 通用的 API 请求错误处理
 * @param response - fetch 响应对象
 * @param defaultMessage - 默认错误信息
 * @throws Error - 抛出有意义的错误信息
 */
export async function handleApiError(
  response: Response,
  defaultMessage: string = '请求失败'
): Promise<never> {
  const errorMessage = await extractErrorMessage(response, defaultMessage);
  throw new Error(errorMessage);
}

/**
 * 验证 API 响应并返回数据或抛出错误
 * @param response - fetch 响应对象
 * @param defaultMessage - 默认错误信息
 * @returns 解析后的 JSON 数据
 */
export async function validateResponse<T>(
  response: Response,
  defaultMessage: string = '请求失败'
): Promise<T> {
  if (!response.ok) {
    // 401 → 派发全局事件，AuthContext 监听后执行自动登出
    if (response.status === 401) {
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
    }
    await handleApiError(response, defaultMessage);
  }
  
  // 处理 204 No Content 或空响应体的情况
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null as unknown as T;
  }

  try {
    return await response.json() as T;
  } catch {
    // 如果解析 JSON 失败（例如空体），返回 null
    return null as unknown as T;
  }
}

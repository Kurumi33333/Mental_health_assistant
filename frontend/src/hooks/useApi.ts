/**
 * 通用API数据获取Hook
 * 解决前端重复的数据加载逻辑
 * 
 * 使用示例：
 *   const { data, isLoading, error, refetch } = useApi(
 *     () => api.getConversations()
 *   );
 */
import { useState, useEffect, useCallback, useRef } from 'react';

export interface UseApiOptions<T> {
  /** 是否在组件挂载时立即执行 */
  immediate?: boolean;
  /** 初始数据 */
  initialData?: T;
  /** 成功回调 */
  onSuccess?: (data: T) => void;
  /** 错误回调 */
  onError?: (error: Error) => void;
  /** 依赖项数组 */
  deps?: React.DependencyList;
}

export interface UseApiResult<T> {
  /** 响应数据 */
  data: T | null;
  /** 加载状态 */
  isLoading: boolean;
  /** 错误信息 */
  error: Error | null;
  /** 手动重新获取数据 */
  refetch: () => Promise<void>;
  /** 设置数据（用于乐观更新） */
  setData: React.Dispatch<React.SetStateAction<T | null>>;
}

/**
 * 通用API数据获取Hook
 * 
 * @param fetcher - 返回Promise的API调用函数
 * @param options - 配置选项
 * @returns API状态和控制函数
 */
export function useApi<T>(
  fetcher: () => Promise<T>,
  options: UseApiOptions<T> = {}
): UseApiResult<T> {
  const {
    immediate = true,
    initialData = null,
    onSuccess,
    onError,
    deps = [],
  } = options;

  const [data, setData] = useState<T | null>(initialData);
  const [isLoading, setIsLoading] = useState(immediate);
  const [error, setError] = useState<Error | null>(null);

  // 使用ref避免闭包问题
  const isMountedRef = useRef(true);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const execute = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const result = await fetcherRef.current();

      if (isMountedRef.current) {
        setData(result);
        onSuccess?.(result);
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      
      if (isMountedRef.current) {
        setError(error);
        onError?.(error);
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [onSuccess, onError]);

  useEffect(() => {
    isMountedRef.current = true;

    if (immediate) {
      execute();
    }

    return () => {
      isMountedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return {
    data,
    isLoading,
    error,
    refetch: execute,
    setData,
  };
}

/**
 * API数据获取Hook（带分页）
 */
export interface UsePaginatedApiOptions<T> extends UseApiOptions<T> {
  initialPage?: number;
  pageSize?: number;
  /** 判断是否还有下一页，不传时使用默认逻辑（数组非空） */
  hasMore?: (data: T) => boolean;
}

export interface UsePaginatedApiResult<T> extends UseApiResult<T> {
  page: number;
  setPage: (page: number) => void;
  nextPage: () => void;
  prevPage: () => void;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export function usePaginatedApi<T>(
  fetcher: (page: number, pageSize: number) => Promise<T>,
  options: UsePaginatedApiOptions<T> = {}
): UsePaginatedApiResult<T> {
  const { initialPage = 1, pageSize = 10, hasMore, ...restOptions } = options;
  const [page, setPage] = useState(initialPage);

  const apiResult = useApi(
    () => fetcher(page, pageSize),
    {
      ...restOptions,
      deps: [page, ...(restOptions.deps || [])],
    }
  );

  const hasNextPage = hasMore
    ? (apiResult.data ? hasMore(apiResult.data) : false)
    : Array.isArray(apiResult.data) && (apiResult.data as unknown[]).length >= pageSize;
  const hasPrevPage = page > 1;

  const nextPage = useCallback(() => {
    if (hasNextPage) {
      setPage(p => p + 1);
    }
  }, [hasNextPage]);

  const prevPage = useCallback(() => {
    if (hasPrevPage) {
      setPage(p => Math.max(1, p - 1));
    }
  }, [hasPrevPage]);

  return {
    ...apiResult,
    page,
    setPage,
    nextPage,
    prevPage,
    hasNextPage,
    hasPrevPage,
  };
}

/**
 * API数据获取Hook（带轮询）
 */
export interface UsePollingApiOptions<T> extends UseApiOptions<T> {
  /** 轮询间隔（毫秒） */
  interval: number;
  /** 是否启用轮询 */
  enabled?: boolean;
}

export function usePollingApi<T>(
  fetcher: () => Promise<T>,
  options: UsePollingApiOptions<T>
): UseApiResult<T> {
  const { interval, enabled = true, ...restOptions } = options;
  const apiResult = useApi(fetcher, restOptions);

  useEffect(() => {
    if (!enabled) return;

    const timer = setInterval(() => {
      apiResult.refetch();
    }, interval);

    return () => clearInterval(timer);
  }, [enabled, interval, apiResult.refetch]);

  return apiResult;
}

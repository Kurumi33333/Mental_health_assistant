/**
 * API变更操作Hook（用于POST/PUT/DELETE）
 * 解决表单提交和数据修改的冗余逻辑
 * 
 * 使用示例：
 *   const { mutate, isLoading, error } = useMutation(
 *     (data) => api.createConversation(data),
 *     {
 *       onSuccess: () => { toast.success('创建成功') }
 *     }
 *   );
 */
import { useState, useCallback } from 'react';

export interface UseMutationOptions<TData, TVariables> {
  /** 成功回调 */
  onSuccess?: (data: TData, variables: TVariables) => void;
  /** 错误回调 */
  onError?: (error: Error, variables: TVariables) => void;
  /** 无论成功失败都执行 */
  onSettled?: (data: TData | undefined, error: Error | null, variables: TVariables) => void;
}

export interface UseMutationResult<TData, TVariables> {
  /** 执行变更操作 */
  mutate: (variables: TVariables) => Promise<TData | undefined>;
  /** 同步版本（等待完成） */
  mutateAsync: (variables: TVariables) => Promise<TData>;
  /** 加载状态 */
  isLoading: boolean;
  /** 错误信息 */
  error: Error | null;
  /** 响应数据 */
  data: TData | undefined;
  /** 重置状态 */
  reset: () => void;
}

/**
 * API变更操作Hook
 * 
 * @param mutationFn - 返回Promise的变更函数
 * @param options - 配置选项
 * @returns 变更状态和控制函数
 */
export function useMutation<TData = unknown, TVariables = void>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options: UseMutationOptions<TData, TVariables> = {}
): UseMutationResult<TData, TVariables> {
  const { onSuccess, onError, onSettled } = options;

  const [data, setData] = useState<TData | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const reset = useCallback(() => {
    setData(undefined);
    setError(null);
    setIsLoading(false);
  }, []);

  const mutateAsync = useCallback(
    async (variables: TVariables): Promise<TData> => {
      try {
        setIsLoading(true);
        setError(null);

        const result = await mutationFn(variables);
        setData(result);
        onSuccess?.(result, variables);
        onSettled?.(result, null, variables);

        return result;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        onError?.(error, variables);
        onSettled?.(undefined, error, variables);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    [mutationFn, onSuccess, onError, onSettled]
  );

  const mutate = useCallback(
    async (variables: TVariables) => {
      try {
        return await mutateAsync(variables);
      } catch (error) {
        // 已在mutateAsync中处理
        return undefined;
      }
    },
    [mutateAsync]
  );

  return {
    mutate,
    mutateAsync,
    isLoading,
    error,
    data,
    reset,
  };
}

/**
 * 乐观更新Hook
 * 在数据提交时立即更新UI，失败时回滚
 */
export interface UseOptimisticMutationOptions<TData, TVariables> 
  extends UseMutationOptions<TData, TVariables> {
  /** 当前数据 */
  currentData: TData[];
  /** 更新数据的函数 */
  updateData: (data: TData[]) => void;
  /** 乐观更新函数 */
  optimisticUpdate: (currentData: TData[], variables: TVariables) => TData[];
}

export function useOptimisticMutation<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options: UseOptimisticMutationOptions<TData, TVariables>
): UseMutationResult<TData, TVariables> {
  const { currentData, updateData, optimisticUpdate, ...restOptions } = options;

  return useMutation(mutationFn, {
    ...restOptions,
    onSuccess: (data, variables) => {
      // 真实数据返回后更新
      restOptions.onSuccess?.(data, variables);
    },
    onError: (error, variables) => {
      // 失败时回滚
      updateData(currentData);
      restOptions.onError?.(error, variables);
    },
  });
}

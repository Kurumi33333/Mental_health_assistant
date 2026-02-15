/**
 * Hooks 统一导出
 * 方便统一导入所有自定义Hooks
 */

// 数据获取Hooks
export { 
  useApi, 
  usePaginatedApi, 
  usePollingApi,
  type UseApiOptions,
  type UseApiResult,
  type UsePaginatedApiOptions,
  type UsePaginatedApiResult,
  type UsePollingApiOptions,
} from './useApi';

// 数据变更Hooks
export {
  useMutation,
  useOptimisticMutation,
  type UseMutationOptions,
  type UseMutationResult,
  type UseOptimisticMutationOptions,
} from './useMutation';

// 表单处理Hooks
export {
  useForm,
  useSimpleForm,
  validators,
  type UseFormOptions,
  type UseFormResult,
} from './useForm';

// 编辑状态Hooks
export {
  useEditState,
  type UseEditStateOptions,
  type UseEditStateResult,
} from './useEditState';

// 页面状态管理Hooks
export {
  useAssessment,
  type UseAssessmentOptions,
  type UseAssessmentResult,
} from './useAssessment';

export {
  useChatState,
  type UseChatStateResult,
} from './useChatState';

/**
 * 使用示例集合
 */

// 示例1: 数据获取
// import { useApi } from '@/hooks';
// const { data, isLoading } = useApi(() => api.getData());

// 示例2: 数据变更
// import { useMutation } from '@/hooks';
// const { mutate } = useMutation(api.create);

// 示例3: 表单处理
// import { useForm, validators } from '@/hooks';
// const form = useForm({ initialValues, onSubmit });

// 示例4: 编辑状态
// import { useEditState } from '@/hooks';
// const { isEditing, editValue, startEdit, saveEdit } = useEditState({ initialValue, onSave });

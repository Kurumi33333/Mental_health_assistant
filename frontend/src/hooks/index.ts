/**
 * Hooks 统一导出
 * 方便统一导入所有自定义Hooks
 */

// TanStack Query（推荐用于数据获取 & 变更）
export { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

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
  useStepQuestionFlow,
  type UseStepQuestionFlowResult,
} from './useStepQuestionFlow';

export {
  useChatState,
  type UseChatStateResult,
} from './useChatState';

export {
  useMessageCache,
  type UseMessageCacheResult,
} from './useMessageCache';

export {
  useWelcomeBubblePhysics,
  type WelcomeBubblePhysicsConfig,
  type UseWelcomeBubblePhysicsResult,
} from './useWelcomeBubblePhysics';

export { useGlassCardSpotlight } from './useGlassCardSpotlight';

export { useMotionPreferences } from './useMotionPreferences';

/**
 * 使用示例集合
 */

// 示例1: 数据获取（TanStack Query）
// import { useQuery } from '@/hooks';
// const { data, isLoading } = useQuery({ queryKey: ['key'], queryFn: () => api.getData() });

// 示例2: 数据变更（TanStack Query）
// import { useMutation } from '@/hooks';
// const { mutate } = useMutation({ mutationFn: api.create });

// 示例3: 表单处理
// import { useForm, validators } from '@/hooks';
// const form = useForm({ initialValues, onSubmit });

// 示例4: 编辑状态
// import { useEditState } from '@/hooks';
// const { isEditing, editValue, startEdit, saveEdit } = useEditState({ initialValue, onSave });

/**
 * 通用表单处理Hook
 * 解决表单状态管理冗余问题
 * 
 * 使用示例：
 *   const { values, errors, handleChange, handleSubmit } = useForm({
 *     initialValues: { email: '', password: '' },
 *     validate: (values) => { ... },
 *     onSubmit: async (values) => { ... }
 *   });
 */
import { useState, useCallback, type FormEvent, type ChangeEvent } from 'react';

type FormErrors<T> = Partial<Record<keyof T, string>>;

export interface UseFormOptions<T> {
  /** 初始值 */
  initialValues: T;
  /** 验证函数 */
  validate?: (values: T) => FormErrors<T>;
  /** 提交函数 */
  onSubmit: (values: T) => Promise<void> | void;
  /** 提交成功回调 */
  onSuccess?: () => void;
  /** 提交失败回调 */
  onError?: (error: Error) => void;
}

export interface UseFormResult<T> {
  /** 表单值 */
  values: T;
  /** 错误信息 */
  errors: FormErrors<T>;
  /** 是否提交中 */
  isSubmitting: boolean;
  /** 字段是否被触摸过 */
  touched: Partial<Record<keyof T, boolean>>;
  /** 处理输入变化 */
  handleChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  /** 设置字段值 */
  setFieldValue: (field: keyof T, value: any) => void;
  /** 设置字段错误 */
  setFieldError: (field: keyof T, error: string) => void;
  /** 设置字段为已触摸 */
  setFieldTouched: (field: keyof T, touched?: boolean) => void;
  /** 处理表单提交 */
  handleSubmit: (e: FormEvent) => Promise<void>;
  /** 重置表单 */
  reset: () => void;
  /** 设置多个值 */
  setValues: (values: Partial<T>) => void;
}

/**
 * 通用表单处理Hook
 */
export function useForm<T extends Record<string, any>>(
  options: UseFormOptions<T>
): UseFormResult<T> {
  const { initialValues, validate, onSubmit, onSuccess, onError } = options;

  const [values, setValuesState] = useState<T>(initialValues);
  const [errors, setErrors] = useState<FormErrors<T>>({});
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const { name, value, type } = e.target;
      const fieldValue = type === 'checkbox' 
        ? (e.target as HTMLInputElement).checked 
        : value;

      setValuesState(prev => ({
        ...prev,
        [name]: fieldValue,
      }));

      // 清除该字段的错误
      if (errors[name as keyof T]) {
        setErrors(prev => ({
          ...prev,
          [name]: undefined,
        }));
      }
    },
    [errors]
  );

  const setFieldValue = useCallback((field: keyof T, value: any) => {
    setValuesState(prev => ({
      ...prev,
      [field]: value,
    }));
  }, []);

  const setFieldError = useCallback((field: keyof T, error: string) => {
    setErrors(prev => ({
      ...prev,
      [field]: error,
    }));
  }, []);

  const setFieldTouched = useCallback((field: keyof T, isTouched = true) => {
    setTouched(prev => ({
      ...prev,
      [field]: isTouched,
    }));
  }, []);

  const setValues = useCallback((newValues: Partial<T>) => {
    setValuesState(prev => ({
      ...prev,
      ...newValues,
    }));
  }, []);

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();

      // 标记所有字段为已触摸
      const allTouched = Object.keys(values).reduce((acc, key) => ({
        ...acc,
        [key]: true,
      }), {});
      setTouched(allTouched);

      // 验证表单
      const validationErrors = validate?.(values) || {};
      
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        return;
      }

      // 提交表单
      try {
        setIsSubmitting(true);
        setErrors({});
        await onSubmit(values);
        onSuccess?.();
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        onError?.(err);
        // 可以设置通用错误
        setFieldError('_form' as keyof T, err.message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [values, validate, onSubmit, onSuccess, onError, setFieldError]
  );

  const reset = useCallback(() => {
    setValuesState(initialValues);
    setErrors({});
    setTouched({});
    setIsSubmitting(false);
  }, [initialValues]);

  return {
    values,
    errors,
    isSubmitting,
    touched,
    handleChange,
    setFieldValue,
    setFieldError,
    setFieldTouched,
    handleSubmit,
    reset,
    setValues,
  };
}

/**
 * 简化版表单Hook（用于简单表单）
 */
export function useSimpleForm<T extends Record<string, any>>(
  initialValues: T,
  onSubmit: (values: T) => Promise<void> | void
) {
  return useForm({
    initialValues,
    onSubmit,
  });
}

/**
 * 常用验证器
 */
export const validators = {
  required: (value: any) => {
    if (!value || (typeof value === 'string' && !value.trim())) {
      return '此字段为必填项';
    }
    return undefined;
  },

  email: (value: string) => {
    if (!value) return undefined;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      return '请输入有效的邮箱地址';
    }
    return undefined;
  },

  minLength: (min: number) => (value: string) => {
    if (!value) return undefined;
    if (value.length < min) {
      return `至少需要${min}个字符`;
    }
    return undefined;
  },

  maxLength: (max: number) => (value: string) => {
    if (!value) return undefined;
    if (value.length > max) {
      return `最多${max}个字符`;
    }
    return undefined;
  },

  pattern: (regex: RegExp, message: string) => (value: string) => {
    if (!value) return undefined;
    if (!regex.test(value)) {
      return message;
    }
    return undefined;
  },

  compose: (...validators: Array<(value: any) => string | undefined>) => (value: any) => {
    for (const validator of validators) {
      const error = validator(value);
      if (error) return error;
    }
    return undefined;
  },

  /**
   * 密码强度验证（注册 / 修改密码统一规则）：≥8位、含字母、含数字
   */
  password: (value: string) => {
    if (!value) return '密码不能为空';
    if (value.length < 8) return '密码至少需要 8 个字符';
    if (!/[A-Za-z]/.test(value)) return '密码需包含字母';
    if (!/\d/.test(value)) return '密码需包含数字';
    return undefined;
  },
};

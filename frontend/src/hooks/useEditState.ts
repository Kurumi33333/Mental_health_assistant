/**
 * 编辑状态管理 Hook
 * 用于管理编辑/删除模式的通用逻辑
 * 
 * 使用示例：
 *   const { isEditing, isDeleting, editValue, startEdit, saveEdit, deleteItem } = useEditState({
 *     initialValue: title,
 *     onSave: (newValue) => renameItem(id, newValue),
 *     onDelete: () => deleteItem(id),
 *   });
 */
import { useState, useCallback, useEffect } from 'react';

export interface UseEditStateOptions<T> {
  /** 初始值 */
  initialValue: T;
  /** 保存回调 */
  onSave: (value: T) => Promise<void> | void;
  /** 删除回调 */
  onDelete?: () => Promise<void> | void;
  /** 验证函数 */
  validate?: (value: T) => boolean;
}

export interface UseEditStateResult<T> {
  /** 是否处于编辑模式 */
  isEditing: boolean;
  /** 是否处于删除确认模式 */
  isDeleting: boolean;
  /** 编辑值 */
  editValue: T;
  /** 是否正在保存 */
  isSaving: boolean;
  /** 开始编辑 */
  startEdit: () => void;
  /** 保存编辑 */
  saveEdit: () => Promise<void>;
  /** 取消编辑 */
  cancelEdit: () => void;
  /** 开始删除确认 */
  startDelete: () => void;
  /** 确认删除 */
  confirmDelete: () => Promise<void>;
  /** 取消删除 */
  cancelDelete: () => void;
  /** 更新编辑值 */
  setEditValue: (value: T) => void;
  /** 处理键盘事件（Enter 保存，Escape 取消） */
  handleKeyDown: (e: React.KeyboardEvent) => Promise<void>;
}

export function useEditState<T = string>(
  options: UseEditStateOptions<T>
): UseEditStateResult<T> {
  const { initialValue, onSave, onDelete, validate } = options;

  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [editValue, setEditValue] = useState<T>(initialValue);
  const [isSaving, setIsSaving] = useState(false);

  // 初始值变化时同步编辑值
  useEffect(() => {
    if (!isEditing) {
      setEditValue(initialValue);
    }
  }, [initialValue, isEditing]);

  const startEdit = useCallback(() => {
    setIsEditing(true);
    setEditValue(initialValue);
  }, [initialValue]);

  const cancelEdit = useCallback(() => {
    setIsEditing(false);
    setEditValue(initialValue);
  }, [initialValue]);

  const saveEdit = useCallback(async () => {
    // 验证值
    if (validate && !validate(editValue)) {
      return;
    }

    // 值没有变化，直接关闭编辑
    if (editValue === initialValue) {
      setIsEditing(false);
      return;
    }

    try {
      setIsSaving(true);
      await onSave(editValue);
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  }, [editValue, initialValue, onSave, validate]);

  const startDelete = useCallback(() => {
    setIsDeleting(true);
  }, []);

  const cancelDelete = useCallback(() => {
    setIsDeleting(false);
  }, []);

  const confirmDelete = useCallback(async () => {
    try {
      setIsSaving(true);
      await onDelete?.();
      setIsDeleting(false);
    } finally {
      setIsSaving(false);
    }
  }, [onDelete]);

  const handleKeyDown = useCallback(
    async (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        await saveEdit();
      } else if (e.key === 'Escape') {
        cancelEdit();
      }
    },
    [saveEdit, cancelEdit]
  );

  return {
    isEditing,
    isDeleting,
    editValue,
    isSaving,
    startEdit,
    saveEdit,
    cancelEdit,
    startDelete,
    confirmDelete,
    cancelDelete,
    setEditValue,
    handleKeyDown,
  };
}

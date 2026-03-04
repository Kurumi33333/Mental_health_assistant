import React, { useRef, useEffect, useCallback, useMemo } from "react";
import { Trash2, Pencil, Check, X, Pin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dropdown, type DropdownMenuItem } from "@/components/common/ActionDropdown";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useEditState } from "@/hooks/useEditState";

interface ChatItemProps {
  id: number;
  title: string;
  timestamp: string;
  isActive: boolean;
  onClick: () => void;
  onDelete: (id: number) => void | Promise<void>;
  onRename?: (id: number, newTitle: string) => void | Promise<void>;
  onPin?: (id: number) => void;
}

const ChatItem: React.FC<ChatItemProps> = ({ id, title, timestamp, isActive, onClick, onDelete, onRename, onPin }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  // 防止 onBlur + 按钮 onClick 双重触发 saveEdit
  const isMouseDownOnActionRef = useRef(false);

  const {
    isEditing,
    isDeleting,
    editValue,
    isSaving,
    startEdit,
    saveEdit,
    cancelEdit,
    setEditValue,
    handleKeyDown,
    startDelete,
    confirmDelete,
    cancelDelete,
  } = useEditState<string>({
    initialValue: title,
    onSave: async (newValue) => {
      const trimmedTitle = newValue.trim();
      if (trimmedTitle && trimmedTitle !== title && onRename) {
        await onRename(id, trimmedTitle);
      }
    },
    onDelete: async () => onDelete(id),
    validate: (value) => value.trim().length > 0,
  });

  // 进入编辑模式时聚焦输入框
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  // onBlur 时检查是否因为点击了操作按钮而失焦，避免双重触发
  const handleBlur = useCallback(() => {
    // 如果是因为点击了保存/取消按钮，跳过 blur 触发的 save
    if (isMouseDownOnActionRef.current) {
      isMouseDownOnActionRef.current = false;
      return;
    }
    saveEdit();
  }, [saveEdit]);

  // 构建下拉菜单项（useMemo 确保引用稳定）
  const dropdownMenuItems: DropdownMenuItem[] = useMemo(() => [
    {
      id: 'pin',
      label: '置顶',
      icon: Pin,
      onClick: () => onPin?.(id),
      disabled: isSaving,
    },
    {
      id: 'edit',
      label: '编辑对话名',
      icon: Pencil,
      onClick: () => startEdit(),
      disabled: isSaving,
    },
    {
      id: 'delete',
      label: '删除',
      icon: Trash2,
      variant: 'destructive',
      // 点击删除先弹确认弹窗，而不是直接执行删除
      onClick: () => startDelete(),
      disabled: isSaving,
    },
  ], [id, onPin, isSaving, startEdit, startDelete]);

  // 编辑模式
  if (isEditing) {
    return (
      <div
        className={`relative w-full px-3 py-2 rounded-[var(--radius-lg)] ${
          isActive ? "bg-black/[0.06] dark:bg-white/[0.08]" : "bg-black/[0.03] dark:bg-white/[0.04]"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          <Input
            ref={inputRef}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
            disabled={isSaving}
            className="h-7 text-[13px] bg-black/[0.03] dark:bg-white/5 border-black/[0.10] dark:border-white/20 focus:border-primary"
            maxLength={100}
          />
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              onMouseDown={() => { isMouseDownOnActionRef.current = true; }}
              onClick={saveEdit}
              disabled={isSaving}
              className="btn-ghost-icon text-green-400 hover:text-green-300 hover:bg-green-500/10"
              title="保存"
            >
              <Check className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onMouseDown={() => { isMouseDownOnActionRef.current = true; }}
              onClick={cancelEdit}
              disabled={isSaving}
              className="btn-ghost-icon"
              title="取消"
            >
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // 非编辑模式：显示会话卡片和下拉菜单
  return (
    <>
      <div
        className={`group relative w-full text-left px-3 py-2.5 transition-[background-color] duration-150 cursor-pointer ${
          isActive ? "bg-black/[0.06] dark:bg-white/[0.08]" : "hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
        } rounded-[var(--radius-lg)]`}
        onClick={onClick}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0 overflow-hidden">
            <div
              className={`text-[13px] font-medium leading-[1.4] transition-colors duration-150 ${
                isActive ? "text-foreground/90" : "text-foreground/65"
              } line-clamp-2 break-words`}
              title={title}
            >
              {title}
            </div>
            <div className="text-[11px] text-foreground/35 mt-0.5">{timestamp}</div>
          </div>
          <div
            className="opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex-shrink-0 ml-1"
            onClick={(e) => e.stopPropagation()}
          >
            <Dropdown
              items={dropdownMenuItems}
              triggerTitle="更多操作"
            />
          </div>
        </div>
      </div>

      {/* 删除确认弹窗 */}
      <ConfirmDialog
        open={isDeleting}
        title="删除会话"
        description={`确定要删除「${title}」吗？此操作不可撤销。`}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
    </>
  );
};

export default ChatItem;

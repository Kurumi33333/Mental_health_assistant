import React, { useRef, useEffect, useCallback } from "react";
import { Trash2, Pencil, Check, X, Pin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { MessageTime } from "@/components/ui/Typography";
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

  const itemBgClass = isActive ? "bg-[var(--sidebar-active)]" : "hover:bg-[var(--bg-elevated)]";
  const titleColorClass = isActive ? "text-foreground/95" : "text-foreground/70";

  // 编辑模式
  if (isEditing) {
    return (
      <div
        className={`relative w-full px-3 py-2 rounded-[var(--radius-lg)] ${
          isActive ? "bg-accent/70" : "bg-accent/45"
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
            className="h-7 border-input/80 bg-background/45 text-[13px] focus-visible:border-primary/55"
            maxLength={100}
          />
          <div className="flex gap-1">
            <Button
              variant="iconGhost"
              size="iconSm"
              type="button"
              onMouseDown={() => { isMouseDownOnActionRef.current = true; }}
              onClick={saveEdit}
              disabled={isSaving}
              className="text-[color:var(--severity-low)] hover:text-[color:var(--severity-low)] hover:bg-[color:color-mix(in_oklab,var(--severity-low)_14%,transparent)]"
              title="保存"
            >
              <Check className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="iconGhost"
              size="iconSm"
              type="button"
              onMouseDown={() => { isMouseDownOnActionRef.current = true; }}
              onClick={cancelEdit}
              disabled={isSaving}
              title="取消"
            >
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // 非编辑模式：显示会话卡片和快速操作
  return (
    <>
      <div
        className={`group relative w-full cursor-pointer rounded-[var(--radius-md)] px-[var(--space-3)] py-[var(--space-2)] pr-12 transition-[background-color] motion-duration-fast ${itemBgClass}`}
        onClick={onClick}
      >
        {isActive ? <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded bg-[var(--brand-primary)]" /> : null}

        <div className="min-w-0 overflow-hidden">
          <div className={`truncate text-[13px] font-medium ${titleColorClass}`} title={title}>
            {title}
          </div>
          <MessageTime time={timestamp} className="mt-0.5 block text-[11px] text-foreground/35" />
        </div>

        <div
          className="absolute right-2 top-1/2 z-10 -translate-y-1/2 flex items-center gap-0.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)]/92 px-0.5 opacity-0 shadow-sm ring-1 ring-[var(--border-default)] transition-opacity motion-duration-fast pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            type="button"
            variant="iconGhost"
            size="iconSm"
            title="置顶"
            onClick={() => onPin?.(id)}
            disabled={isSaving}
          >
            <Pin className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="iconGhost"
            size="iconSm"
            title="重命名"
            onClick={() => startEdit()}
            disabled={isSaving}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="iconDanger"
            size="iconSm"
            title="删除"
            onClick={() => startDelete()}
            disabled={isSaving}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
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


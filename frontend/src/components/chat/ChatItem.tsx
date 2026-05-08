import React, { useRef, useEffect, useCallback } from "react";
import { Trash2, Pencil, Check, X, Pin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActionBar } from "@/components/common/ActionBar";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { MessageTime } from "@/components/ui/Typography";
import { AppTooltip } from "@/components/ui/tooltip";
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

  const itemBgClass = isActive ? "bg-[var(--sidebar-active)]" : "hover:bg-[var(--bg-hover)]";
  const titleColorClass = isActive ? "text-foreground" : "text-muted-foreground";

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
            className="text-token-body-sm h-7"
            maxLength={100}
          />
          <div className="flex gap-1">
            <Button
              variant="iconGlassSuccess"
              size="iconXs"
              type="button"
              onMouseDown={() => { isMouseDownOnActionRef.current = true; }}
              onClick={saveEdit}
              disabled={isSaving}
              tooltip="保存"
              tooltipSide="top"
              tooltipSideOffset={6}
              tooltipDelayDuration={240}
              aria-label="保存"
            >
              <Check className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="iconGlass"
              size="iconXs"
              type="button"
              onMouseDown={() => { isMouseDownOnActionRef.current = true; }}
              onClick={cancelEdit}
              disabled={isSaving}
              tooltip="取消"
              tooltipSide="top"
              tooltipSideOffset={6}
              tooltipDelayDuration={240}
              aria-label="取消"
            >
              <X className="h-3.5 w-3.5" />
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
        className={`group relative w-full min-w-0 cursor-pointer rounded-[var(--radius-md)] py-[var(--space-2)] pl-[var(--space-3)] pr-[calc(var(--space-3)+var(--space-6)*3+var(--space-1)*2)] transition-colors motion-duration-fast ${itemBgClass}`}
        onClick={onClick}
      >
        {isActive ? <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded bg-[var(--brand-primary)]" /> : null}

        <div className="min-w-0 overflow-hidden">
          <AppTooltip content={title}>
            <div className={`block w-full max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-token-body-sm font-medium ${titleColorClass}`}>
              {title}
            </div>
          </AppTooltip>
          <MessageTime time={timestamp} className="text-token-meta mt-0.5 block w-full max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-muted-foreground" />
        </div>

        <ActionBar.Root
          variant="glass-boundary-safe"
          mode="group"
          placement="overlay"
          className="right-[var(--space-3)] top-1/2 -translate-y-1/2"
        >
          <ActionBar.Item
            label="置顶"
            tooltip="置顶"
            tooltipSide="top"
            tooltipSideOffset={6}
            tooltipDelayDuration={280}
            onClick={() => onPin?.(id)}
            disabled={isSaving}
          >
            <Pin className="h-3.5 w-3.5" />
          </ActionBar.Item>
          <ActionBar.Item
            label="重命名"
            tooltip="重命名"
            tooltipSide="top"
            tooltipSideOffset={6}
            tooltipDelayDuration={280}
            onClick={() => startEdit()}
            disabled={isSaving}
          >
            <Pencil className="h-3.5 w-3.5" />
          </ActionBar.Item>
          <ActionBar.Item
            label="删除"
            variant="danger"
            tooltip="删除"
            tooltipSide="top"
            tooltipSideOffset={6}
            tooltipDelayDuration={280}
            onClick={() => startDelete()}
            disabled={isSaving}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </ActionBar.Item>
        </ActionBar.Root>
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

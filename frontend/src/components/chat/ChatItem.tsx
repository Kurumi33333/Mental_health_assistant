import React, { useState, useRef, useEffect } from "react";
import { Trash2, Pencil, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

interface ChatItemProps {
  id: number;
  title: string;
  timestamp: string;
  isActive: boolean;
  onClick: () => void;
  onDelete: (id: number) => void;
  onRename?: (id: number, newTitle: string) => void;
}

const ChatItem: React.FC<ChatItemProps> = ({ id, title, timestamp, isActive, onClick, onDelete, onRename }) => {
  const [isConfirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(title);
  const inputRef = useRef<HTMLInputElement>(null);

  // 进入编辑模式时聚焦输入框
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  // 同步外部 title 变化
  useEffect(() => {
    setEditTitle(title);
  }, [title]);

  const handleConfirmDelete = () => {
    onDelete(id);
    setConfirmDialogOpen(false);
  };

  const handleCancelDelete = () => {
    setConfirmDialogOpen(false);
  };

  const handleStartEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
    setEditTitle(title);
  };

  const handleSaveEdit = () => {
    const newTitle = editTitle.trim();
    if (newTitle && newTitle !== title && onRename) {
      onRename(id, newTitle);
    }
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditTitle(title);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSaveEdit();
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  };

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
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleSaveEdit}
            className="h-7 text-[13px] bg-black/[0.03] dark:bg-white/5 border-black/[0.10] dark:border-white/20 focus:border-primary"
            maxLength={100}
          />
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleSaveEdit}
              className="btn-ghost-icon text-green-400 hover:text-green-300 hover:bg-green-500/10"
              title="保存"
            >
              <Check className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleCancelEdit}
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
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex-shrink-0 ml-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleStartEdit}
              title="重命名"
              className="btn-ghost-icon"
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                setConfirmDialogOpen(true);
              }}
              title="删除会话"
              className="btn-ghost-danger"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={isConfirmDialogOpen}
        title="确认删除"
        description="您确定要删除此会话吗？此操作无法撤销。"
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </>
  );
};

export default ChatItem;
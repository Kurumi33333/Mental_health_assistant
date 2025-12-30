import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

interface ChatItemProps {
  id: number;
  title: string;
  timestamp: string;
  isActive: boolean;
  onClick: () => void;
  onDelete: (id: number) => void;
}

const ChatItem: React.FC<ChatItemProps> = ({ id, title, timestamp, isActive, onClick, onDelete }) => {
  const [isConfirmDialogOpen, setConfirmDialogOpen] = useState(false);


  const handleConfirmDelete = () => {
    onDelete(id);
    setConfirmDialogOpen(false);
  };

  const handleCancelDelete = () => {
    setConfirmDialogOpen(false);
  };

  return (
    <>
      <div
        className={`group relative w-full text-left px-3 py-2.5 transition-[background-color] duration-150 cursor-pointer ${
          isActive ? "bg-white/[0.08]" : "hover:bg-white/[0.05]"
        } rounded-[var(--radius-lg)]`}
        onClick={onClick}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div
              className={`text-[13px] font-medium truncate transition-colors duration-150 ${
                isActive ? "text-white/95" : "text-white/75"
              }`}
            >
              {title}
            </div>
            <div className="text-[11px] text-white/40 mt-0.5">{timestamp}</div>
          </div>
          <Button
            variant="destructive"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              setConfirmDialogOpen(true);
            }}
            title="删除会话"
            className="opacity-0 group-hover:opacity-100 transition-opacity duration-150"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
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
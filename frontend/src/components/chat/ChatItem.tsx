import React, { useRef, useCallback } from "react";
import { Trash2, Pencil, Check, X, Pin, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActionBar } from "@/components/common/ActionBar";
import { StateSwap } from "@/components/common";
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

  // 进入编辑模式时聚焦输入框。
  //
  // ⚠️ 这里**不能**用 `useEffect(..., [isEditing])` 去读 ref：
  //    StateSwap 是 `AnimatePresence mode="wait"`，输入框比 `isEditing` 变化**晚一个
  //    退场时长**才挂载；effect 跑的那一刻 `ref.current` 还是 null，而 deps 不变、
  //    不会再跑第二次 —— 结果就是输入框不自动聚焦，用户得再点一下才能改名。
  //    （真实踩过：headless 采样里 `document.activeElement === input` 一直是 false。）
  //    改用「回调 ref」：它在输入框**挂载的那一帧**被调用，时序上永远对得上。
  const focusInput = useCallback((node: HTMLInputElement | null) => {
    if (!node) return;
    node.focus();
    node.select();
  }, []);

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

  // 「编辑模式 ↔ 会话卡片」是同一行的两态，交给 StateSwap 统一编排退场/入场，
  // 不再各自 `return`（各自 return 的话 StateSwap 看不到 key 变化，编排不起来）。
  //
  // ⚠️ 用 speed="fast"（120ms）而不是默认的 normal（220ms）：
  //    mode="wait" 下新内容要等旧内容退场跑完才挂载，重命名是「点了就要能打字」的场景，
  //    220ms 的空窗会明显觉得迟钝。
  //    附带好处：两态行高不同（编辑行更矮），换行恰好发生在旧内容已淡到 0 的那一帧，
  //    列表的纵向位移被淡入淡出盖住了。
  //
  // ⚠️ 删除确认弹窗必须留在 StateSwap **外面**：mode="wait" 期间旧内容仍在 DOM 里，
  //    放进去会被复制一份。
  return (
    <>
      <StateSwap stateKey={isEditing ? 'chat-item-editing' : 'chat-item-idle'} speed="fast">
        {isEditing ? (
      <div
        className={`relative w-full px-3 py-2 rounded-[var(--radius-lg)] ${
          isActive ? "bg-accent/70" : "bg-accent/45"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          <Input
            ref={focusInput}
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
              {/* 保存中的反馈：原来只有 `disabled`，而 disabled 的图标按钮
                  几乎看不出变化 —— 用户会以为没点上。这里把 ✓ 换成旋转的 spinner，
                  与 LoadingState / StatefulButton 同一套旋转约定（reduced motion 下停转）。 */}
              {isSaving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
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
        ) : (
      // 非编辑模式：显示会话卡片和快速操作
      //
      // 结构说明（本次改动的关键）：
      //   会话卡片本体是 <button>，键盘可聚焦、可用 Enter/Space 激活（button 原生行为）。
      //   置顶/重命名/删除三个操作按钮是它的「兄弟节点」而不是子节点——把按钮嵌进
      //   <button> 既违反 HTML 内容模型（button 的内容模型是 phrasing content），
      //   也会触发 a11y 的 nested-interactive 规则（button 不应包含交互元素）。
      //   ActionBar 的显隐由祖先 .group 的 hover / focus-within 驱动（见
      //   ActionBar.module.css 里 `:global(.group:hover) .group-aware` 这类后代选择器），
      //   所以它必须仍留在同一个 .group 容器内，只是从 <button> 里面挪到外面。
      //   行背景色放在外层 div 上：这样鼠标悬停到浮起的操作条时，整行高亮依然保留
      //   （操作条是兄弟节点，若把 hover 放在 button 上，悬停操作条会让高亮消失）。
      //
      //   焦点环用内阴影式的 inset 环（而不是项目通用的那个外扩焦点环工具类）：
      //   本行外层是 ConversationList 里带 overflow: hidden 的容器，卡片又是整宽，
      //   外扩环的 outline-offset 2px 与 4px 光晕会横向被裁掉，等于看不见。
      //   ⚠️ 注意：Tailwind 按「纯文本」扫描源码（注释也算），因此上面这几行刻意
      //   不写出旧类名/工具类名的原文，避免它们被重新编译进 CSS。
      //
      //   ⚠️ `.group` 与 `ActionBar` 的祖先/后代关系不受 StateSwap 影响：
      //   StateSwap 的容器在 `.group` **外面**，ActionBar 仍在 `.group` 里面。
      <div className={`group relative w-full min-w-0 rounded-[var(--radius-md)] transition-colors motion-duration-fast ${itemBgClass}`}>
        {isActive ? <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded bg-[var(--brand-primary)]" /> : null}

        <button
          type="button"
          onClick={onClick}
          aria-current={isActive || undefined}
          className="block w-full min-w-0 cursor-pointer rounded-[var(--radius-md)] py-[var(--space-2)] pl-[var(--space-3)] pr-[calc(var(--space-3)+var(--space-6)*3+var(--space-1)*2)] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          {/* 内层用 <span> 而非 <div>：<button> 只接受 phrasing content */}
          <span className="block min-w-0 overflow-hidden">
            <AppTooltip content={title}>
              <span className={`block w-full max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-token-body-sm font-medium ${titleColorClass}`}>
                {title}
              </span>
            </AppTooltip>
            <MessageTime time={timestamp} className="text-token-meta mt-0.5 block w-full max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-muted-foreground" />
          </span>
        </button>

        <ActionBar.Root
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
        )}
      </StateSwap>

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

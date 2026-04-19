import React, { useState } from 'react';
import { MoreVertical } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

/**
 * 下拉菜单项配置
 */
export interface DropdownMenuItemConfig {
  /** 菜单项唯一标识 */
  id: string;
  /** 显示文本 */
  label: string;
  /** 图标组件 */
  icon?: LucideIcon;
  /** 点击回调 */
  onClick: () => void | Promise<void>;
  /** 按钮变体（如 danger 用于删除项） */
  variant?: 'default' | 'destructive' | 'ghost';
  /** 是否禁用 */
  disabled?: boolean;
}

// 保持向后兼容的别名
export type { DropdownMenuItemConfig as DropdownMenuItem };

interface DropdownProps {
  /** 菜单项配置 */
  items: DropdownMenuItemConfig[];
  /** 触发按钮的提示文本 */
  triggerTitle?: string;
  /** 触发按钮是否显示为加载中 */
  isLoading?: boolean;
  /** 自定义触发按钮类名 */
  triggerClassName?: string;
  /** 自定义菜单容器类名 */
  menuClassName?: string;
}

/**
 * Dropdown — 通用下拉菜单组件
 *
 * 基于 Radix DropdownMenu，特性：
 * - DropdownMenuContent 通过 Portal 渲染到 document.body，不受父级 overflow:hidden 截断
 * - 自动处理点击外部关闭
 * - 支持异步操作（isSaving 防止重入）
 */
export const Dropdown = React.forwardRef<HTMLDivElement, DropdownProps>(
  (
    {
      items,
      triggerTitle = '更多',
      isLoading = false,
      triggerClassName,
      menuClassName,
    },
    ref
  ) => {
    const [open, setOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const handleMenuItemClick = async (item: DropdownMenuItemConfig) => {
      if (item.disabled || isSaving) return;
      setIsSaving(true);
      try {
        await item.onClick();
      } finally {
        setIsSaving(false);
        setOpen(false);
      }
    };

    return (
      <div ref={ref} onClick={(e) => e.stopPropagation()}>
        <DropdownMenu open={open} onOpenChange={setOpen}>
          <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                disabled={isLoading || isSaving}
                data-tooltip={triggerTitle}
                aria-label={triggerTitle}
                className={cn('btn-ghost-icon', triggerClassName)}
              >
              <MoreVertical className="w-3.5 h-3.5" />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            className={cn('min-w-[120px]', menuClassName)}
            // 防止菜单内的点击事件冒泡到会话卡片的 onClick
            onClick={(e) => e.stopPropagation()}
          >
            {items.map((item) => (
              <DropdownMenuItem
                key={item.id}
                disabled={item.disabled || isSaving}
                onSelect={(e) => {
                  // 阻止 Radix 默认的焦点行为干扰后续弹窗
                  e.preventDefault();
                  handleMenuItemClick(item);
                }}
                className={cn(
                  item.variant === 'destructive'
                    ? 'text-destructive focus:bg-destructive/10 focus:text-destructive'
                    : ''
                )}
              >
                {item.icon && <item.icon className="w-4 h-4 flex-shrink-0" />}
                <span>{item.label}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }
);

Dropdown.displayName = 'Dropdown';

export default Dropdown;


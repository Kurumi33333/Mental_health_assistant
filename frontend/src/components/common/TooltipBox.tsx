import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface TooltipBoxProps {
  children: ReactNode;
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/**
 * 通用 Tooltip 容器组件
 * 
 * 用于图表、悬浮提示等场景，提供统一的视觉样式
 * 
 * 设计规范：
 * - 圆角：12px (MD级，符合Tooltip/弹窗规范)
 * - 背景：高透明度白色背景 + 轻微模糊
 * - 边框：极低对比度边框，避免视觉刺激
 * - 阴影：柔和的浮起效果，不过度强调
 */
export function TooltipBox({ children, className, style }: TooltipBoxProps) {
  return (
    <div
      className={cn(
        // 基础样式：MD圆角（12px）
        "rounded-xl",
        // 背景与边框：柔和的玻璃拟态效果
        "bg-white/96 dark:bg-gray-900/96",
        "border border-black/[0.08] dark:border-white/[0.10]",
        "backdrop-blur-sm",
        // 阴影：柔和的悬浮效果
        "shadow-[0_8px_32px_-8px_rgba(0,0,0,0.10)]",
        "dark:shadow-[0_8px_32px_-8px_rgba(0,0,0,0.5)]",
        // 内边距
        "p-3",
        className
      )}
      style={style}
    >
      {children}
    </div>
  );
}

/**
 * Tooltip 标题行组件
 * 带有颜色指示器的标题
 */
interface TooltipTitleProps {
  color?: string;
  title: string;
  className?: string;
}

export function TooltipTitle({ color, title, className }: TooltipTitleProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 pb-2 mb-2",
        "border-b border-black/[0.08] dark:border-white/[0.12]",
        className
      )}
    >
      {color && (
        <div
          className="w-2.5 h-2.5 rounded-full ring-2 ring-white/30"
          style={{ backgroundColor: color }}
        />
      )}
      <p className="text-sm font-medium text-foreground">{title}</p>
    </div>
  );
}

/**
 * Tooltip 数据行组件
 * 标签-数值对
 */
interface TooltipDataRowProps {
  label: string;
  value: string | number;
  /** 系列颜色圆点（多系列图表用） */
  color?: string;
  /** 是否高亮显示（主要数据） */
  highlight?: boolean;
  className?: string;
}

export function TooltipDataRow({ label, value, color, highlight = false, className }: TooltipDataRowProps) {
  return (
    <div className={cn("flex items-center justify-between gap-4 text-xs", className)}>
      <div className="flex items-center gap-2">
        {color && (
          <div
            className="w-2 h-2 rounded-full ring-1 ring-white/20 flex-shrink-0"
            style={{ backgroundColor: color }}
          />
        )}
        <span className="text-muted-foreground">{label}</span>
      </div>
      <span
        className={cn(
          "font-semibold font-mono",
          highlight
            ? "text-primary bg-primary/10 px-1.5 py-0.5 rounded-md"
            : "text-foreground"
        )}
      >
        {value}
      </span>
    </div>
  );
}

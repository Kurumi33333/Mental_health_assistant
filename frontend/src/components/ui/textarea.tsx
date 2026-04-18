import * as React from "react"

import { cn } from "@/lib/utils"

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>

/**
 * 文本域组件
 * 
 * 设计规范：
 * - 圆角：12px (MD级，符合功能层规范)
 * - 最小高度：80px，保证舒适的输入空间
 * - 边框：极低对比度，避免视觉压力
 * - 焦点状态：柔和的主色边框 + 轻微背景变化
 * - 禁用resize，保持布局稳定性
 */
const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          // 基础样式：最小80px高度 + 12px圆角
          "flex min-h-[80px] w-full rounded-[var(--radius-md)]",
          // 边框与背景：语义 token 驱动
          "border border-input/80 bg-[var(--glass-bg-unified)] [backdrop-filter:var(--glass-filter-unified)] [-webkit-backdrop-filter:var(--glass-filter-unified)]",
          // 内边距与字体
          "px-4 py-3 text-token-body-sm text-foreground leading-relaxed",
          // 温和的过渡效果
          "transition-[border-color,background-color,box-shadow] motion-duration-normal motion-ease-out",
          // 占位符：低对比度
          "placeholder:text-muted-foreground/60",
          // 焦点状态：柔和的主色边框 + 轻微背景变亮
          "focus-visible:outline-none",
          "focus-visible:border-primary/55",
          "focus-visible:bg-[var(--glass-bg-unified-hover)]",
          "focus-visible:ring-2 focus-visible:ring-ring/35",
          // 禁用状态
          "disabled:cursor-not-allowed disabled:opacity-45 disabled:bg-muted/40",
          // 禁用拖动调整大小，保持布局稳定
          "resize-none",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }


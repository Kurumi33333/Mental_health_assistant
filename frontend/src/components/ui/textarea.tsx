import * as React from "react"

import { cn } from "@/lib/utils"

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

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
          "flex min-h-[80px] w-full rounded-xl",
          // 边框与背景：极低对比度
          "border border-black/[0.08] dark:border-white/[0.10]",
          "bg-white/70 dark:bg-white/[0.06] backdrop-blur-sm",
          // 内边距与字体
          "px-4 py-3 text-[15px] text-foreground leading-relaxed",
          // 温和的过渡效果
          "transition-[border-color,background-color,box-shadow] duration-250 ease-out",
          // 占位符：低对比度
          "placeholder:text-muted-foreground/50",
          // 焦点状态：柔和的主色边框 + 轻微背景变亮
          "focus-visible:outline-none",
          "focus-visible:border-primary/50",
          "focus-visible:bg-white/90 dark:focus-visible:bg-white/[0.10]",
          "focus-visible:ring-2 focus-visible:ring-primary/15",
          // 禁用状态
          "disabled:cursor-not-allowed disabled:opacity-40 disabled:bg-muted/30",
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

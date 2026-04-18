import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * 输入框组件
 * 
 * 设计规范：
 * - 圆角：12px (MD级，符合功能层规范)
 * - 高度：44px (符合WCAG可访问性标准)
 * - 边框：极低对比度，避免视觉压力
 * - 焦点状态：柔和的主色边框 + 轻微背景变化
 */
const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          // 基础样式：44px高度 + 12px圆角
          "flex h-11 w-full rounded-[var(--radius-md)]",
          // 边框与背景：语义 token 驱动
          "border border-input/80 bg-[var(--glass-bg-unified)] [backdrop-filter:var(--glass-filter-unified)] [-webkit-backdrop-filter:var(--glass-filter-unified)]",
          // 内边距与字体
          "px-4 py-2.5 text-token-body-sm text-foreground",
          // 温和的过渡效果
          "transition-[border-color,background-color,box-shadow] motion-duration-normal motion-ease-out",
          // 文件输入样式
          "file:border-0 file:bg-transparent file:text-token-body-sm file:font-medium file:text-foreground",
          // 占位符：低对比度
          "placeholder:text-muted-foreground/60",
          // 焦点状态：柔和的主色边框 + 轻微背景变亮
          "focus-visible:outline-none",
          "focus-visible:border-primary/55",
          "focus-visible:bg-[var(--glass-bg-unified-hover)]",
          "focus-visible:ring-2 focus-visible:ring-ring/35",
          // 禁用状态
          "disabled:cursor-not-allowed disabled:opacity-45 disabled:bg-muted/40",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }


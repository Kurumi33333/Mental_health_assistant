import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/**
 * 按钮组件变体配置
 * 
 * 设计原则（医疗心理健康产品）：
 * - 确保可点击性：避免按钮看起来像禁用状态
 * - 主CTA按钮清晰但不具压迫感，避免高饱和色
 * - 使用温和的hover/active反馈，不使用剧烈动画
 * - 圆角：12px (MD级，符合按钮规范)
 * - 最小高度：44px (符合WCAG可访问性标准)
 */
const buttonVariants = cva(
  // 基础样式
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-[14px] font-medium " +
  // 过渡：温和的250ms过渡，不过快
  "transition-[background-color,border-color,color,box-shadow] duration-250 ease-out " +
  // 焦点状态：柔和的焦点环
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:ring-offset-2 " +
  // 禁用状态：降低透明度但保持清晰的视觉反馈
  "disabled:pointer-events-none disabled:opacity-40 " +
  // 图标样式
  "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // 主按钮：使用设计系统的trust主色（柔和蓝），确保可点击性
        default:
          "bg-primary text-white shadow-sm " +
          "hover:bg-primary/90 hover:shadow-md " +
          "active:bg-primary/80",
        
        // 发光主按钮：带有着色发光效果的主按钮（推荐用于重要CTA）
        glow:
          "bg-primary/10 text-primary border border-primary/20 shadow-none " +
          "hover:bg-primary hover:text-primary-foreground hover:shadow-xl hover:shadow-primary/20 " +
          "active:bg-primary/90 " +
          "transition-all duration-500",
        
        // 危险/删除按钮：使用柔和红色，降低侵略性
        destructive:
          "bg-[hsl(4,62%,62%)] text-white shadow-sm " +
          "hover:bg-[hsl(4,62%,58%)] hover:shadow-md " +
          "active:bg-[hsl(4,62%,54%)]",
        
        // 轮廓按钮：适度对比度，确保边框可见
        outline:
          "border border-black/[0.12] dark:border-white/[0.14] bg-transparent " +
          "hover:bg-black/[0.04] dark:hover:bg-white/[0.06] " +
          "hover:border-black/[0.16] dark:hover:border-white/[0.18] " +
          "active:bg-black/[0.06] dark:active:bg-white/[0.08]",
        
        // 次要按钮：柔和的灰色背景
        secondary:
          "bg-black/[0.05] dark:bg-white/[0.08] text-foreground " +
          "hover:bg-black/[0.08] dark:hover:bg-white/[0.12] " +
          "active:bg-black/[0.10] dark:active:bg-white/[0.14]",
        
        // 幽灵按钮：极轻的hover反馈
        ghost: 
          "hover:bg-black/[0.05] dark:hover:bg-white/[0.06] " +
          "active:bg-black/[0.08] dark:active:bg-white/[0.08]",
        
        // 链接按钮
        link: 
          "text-primary underline-offset-4 hover:underline",
      },
      size: {
        // 按钮尺寸：遵循MD圆角（12px）和最小44px高度
        default: "h-11 px-5 py-2.5 rounded-xl",  // 44px高度
        sm: "h-9 px-3.5 text-[13px] rounded-xl", // 36px高度
        lg: "h-12 px-6 rounded-xl",              // 48px高度
        icon: "h-11 w-11 rounded-xl",            // 正方形图标按钮
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }

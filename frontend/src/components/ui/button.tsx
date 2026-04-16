import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const CTA_GLOW_VARIANT_STYLES =
  "bg-primary/10 text-primary border border-primary/30 shadow-none " +
  "hover:bg-primary/16 hover:text-primary hover:border-primary/42 hover:shadow-xl hover:shadow-primary/25 " +
  "active:bg-primary/22 " +
  "transition-[background-color,color,border-color,box-shadow] motion-duration-slow motion-ease-out"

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
  // 基础样式：添加 border border-transparent 保持不同 variant 切换时的尺寸稳定性
  "focus-ring-soft inline-flex items-center justify-center gap-2 whitespace-nowrap text-[14px] font-medium border border-transparent " +
  // 过渡：温和的250ms过渡，不过快
  "transition-[background-color,border-color,color,box-shadow] motion-duration-normal motion-ease-out " +
  // 焦点状态：组件内显式声明 + 全局 focus-ring-soft 双保险，确保所有场景稳定生效
  "focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background " +
  // 禁用状态：降低透明度但保持清晰的视觉反馈
  "disabled:pointer-events-none disabled:opacity-40 " +
  // 图标样式
  "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // 主按钮：使用设计系统的trust主色（柔和蓝），确保可点击性
        default:
          "bg-primary text-primary-foreground shadow-sm " +
          "hover:bg-primary/90 hover:shadow-md " +
          "active:bg-primary/85",
        
        // 主 CTA：沿用「开始测评」视觉语义，作为全局关键操作样式
        cta: CTA_GLOW_VARIANT_STYLES,

        // 兼容旧用法（逐步迁移到 cta）
        glow: CTA_GLOW_VARIANT_STYLES,
        
        // 危险/删除按钮：使用柔和红色，降低侵略性
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm " +
          "hover:bg-destructive/90 hover:shadow-md " +
          "active:bg-destructive/85",
        
        // 轮廓按钮：适度对比度，确保边框可见
        outline:
          "border border-input/80 bg-background/40 " +
          "hover:bg-accent/55 hover:border-border " +
          "active:bg-accent/70",
        
        // 次要按钮：柔和的灰色背景
        secondary:
          "bg-secondary/80 text-secondary-foreground " +
          "hover:bg-secondary " +
          "active:bg-secondary/90",
        
        // 幽灵按钮：极轻的hover反馈
        ghost: 
          "hover:bg-accent/55 hover:text-accent-foreground " +
          "active:bg-accent/70",

        // 图标幽灵按钮：用于列表行内轻操作（编辑/复制/置顶）
        iconGhost:
          "text-muted-foreground shadow-none " +
          "hover:bg-accent/65 hover:text-foreground " +
          "active:bg-accent/75",

        // 图标危险按钮：用于删除等高风险轻操作
        iconDanger:
          "text-muted-foreground shadow-none " +
          "hover:bg-destructive/15 hover:text-destructive " +
          "active:bg-destructive/20 focus-visible:ring-destructive/40 focus-visible:border-destructive/45",

        // 玻璃图标按钮：用于消息/会话等轻功能操作，复用全局毛玻璃定义
        iconGlass:
          "bg-transparent text-muted-foreground shadow-none " +
          "hover:bg-transparent hover:text-primary hover:shadow-[0_0_14px_hsl(var(--primary)/0.20)] " +
          "active:bg-transparent focus:bg-transparent focus:border-transparent focus:ring-0 focus:ring-offset-0 focus:outline-none focus:shadow-[0_0_0_1px_hsl(var(--background)/0.65),0_0_0_3px_hsl(var(--severity-low)/0.52),0_0_22px_hsl(var(--severity-low)/0.42)]",

        // 玻璃危险图标按钮：删除等高风险操作，保留危险 focus 提示
        iconGlassDanger:
          "bg-transparent text-muted-foreground shadow-none " +
          "hover:bg-transparent hover:text-destructive hover:shadow-[0_0_14px_hsl(var(--destructive)/0.26)] " +
          "active:bg-transparent focus:bg-transparent focus:border-transparent focus:ring-0 focus:ring-offset-0 focus:outline-none focus:shadow-[0_0_0_1px_hsl(var(--background)/0.65),0_0_0_3px_hsl(var(--destructive)/0.52),0_0_22px_hsl(var(--destructive)/0.42)]",

        // 玻璃成功图标按钮：保存等确认操作
        iconGlassSuccess:
          "bg-transparent text-[color:var(--severity-low)] shadow-none " +
          "hover:bg-transparent hover:text-[color:var(--severity-low)] hover:shadow-[0_0_14px_color-mix(in_oklab,var(--severity-low)_40%,transparent)] " +
          "active:bg-transparent focus:bg-transparent focus:border-transparent focus:ring-0 focus:ring-offset-0 focus:outline-none focus:shadow-[0_0_0_1px_hsl(var(--background)/0.65),0_0_0_3px_color-mix(in_oklab,var(--severity-low)_58%,transparent),0_0_22px_color-mix(in_oklab,var(--severity-low)_46%,transparent)]",

        // 图标成功按钮：用于保存等低风险确认操作
        iconSuccess:
          "text-[color:var(--severity-low)] shadow-none " +
          "hover:bg-[color:color-mix(in_oklab,var(--severity-low)_14%,transparent)] hover:text-[color:var(--severity-low)] " +
          "active:bg-[color:color-mix(in_oklab,var(--severity-low)_20%,transparent)]",
        
        // 链接按钮
        link: 
          "text-primary underline-offset-4 hover:underline",
      },
      size: {
        // 按钮尺寸：遵循MD圆角（12px）和最小44px高度
        default: "h-11 px-5 py-2.5 rounded-[var(--radius-md)]",  // 44px高度
        sm: "h-9 px-3.5 text-[13px] rounded-[var(--radius-md)]", // 36px高度
        lg: "h-12 px-6 rounded-[var(--radius-md)]",              // 48px高度
        icon: "h-11 w-11 rounded-[var(--radius-md)]",            // 标准图标按钮
        iconMd: "h-10 w-10 rounded-[var(--radius-pill)] p-0",    // 聊天发送/停止按钮（40px圆形）
        iconSm: "h-7 w-7 rounded-[var(--radius-sm)] p-0",        // 紧凑图标按钮
        iconXs: "h-6 w-6 rounded-[var(--radius-sm)] p-0",        // 超紧凑图标按钮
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

export { Button }

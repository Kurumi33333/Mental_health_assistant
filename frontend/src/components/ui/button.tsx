import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { AppTooltip } from "@/components/ui/tooltip"

const BUTTON_HOVER_GLOW_STYLES =
  "hover:shadow-[var(--shadow-button-hover-glow)]"

const PRIMARY_CTA_VARIANT_STYLES =
  "[--button-glow-color:var(--brand-primary)] bg-primary text-primary-foreground border-[color:var(--brand-primary)] shadow-[var(--shadow-card)] " +
  `hover:bg-[color:var(--brand-primary)] hover:border-[color:var(--border-emphasis)] ${BUTTON_HOVER_GLOW_STYLES} ` +
  "active:bg-[color:color-mix(in_srgb,var(--brand-primary)_88%,var(--text-primary)_12%)] " +
  "transition-[background-color,color,border-color,box-shadow] motion-duration-slow motion-ease-out"

const SECONDARY_CTA_VARIANT_STYLES =
  "[--button-glow-color:var(--brand-primary)] bg-primary/10 text-primary border-transparent shadow-[var(--shadow-card)] " +
  `hover:bg-[color:color-mix(in_srgb,var(--brand-primary)_24%,transparent)] hover:text-primary hover:border-[color:var(--border-emphasis)] ${BUTTON_HOVER_GLOW_STYLES} ` +
  "active:bg-[color:color-mix(in_srgb,var(--brand-primary)_32%,transparent)] " +
  "transition-[background-color,color,border-color,box-shadow] motion-duration-slow motion-ease-out"

const SEND_BUTTON_VARIANT_STYLES =
  "[--button-glow-color:var(--accent-brand)] bg-[color:var(--accent-brand)] text-primary-foreground border border-[color:var(--accent-brand)] shadow-[var(--shadow-card)] " +
  `hover:bg-[color:var(--brand-primary)] hover:border-[color:var(--brand-primary)] ${BUTTON_HOVER_GLOW_STYLES} ` +
  "active:opacity-95 " +
  "transition-[background-color,border-color,color,box-shadow,opacity] motion-duration-normal motion-ease-out"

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
  "focus-ring-soft text-token-button-md inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium border border-transparent " +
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
        // Primary：实底主色，用于登录、开始测评、提交等全局主操作
        default:
          PRIMARY_CTA_VARIANT_STYLES,
        
        // Primary CTA：与 default 保持一致，供业务语义显式使用
        cta: PRIMARY_CTA_VARIANT_STYLES,

        // Secondary CTA：浅底，用于次级引导
        glow: SECONDARY_CTA_VARIANT_STYLES,

        // 发送按钮：唯一彩色 CTA，统一由 --accent-brand 驱动
        send: SEND_BUTTON_VARIANT_STYLES,
        
        // 危险/删除按钮：使用柔和红色，降低侵略性
        destructive:
          "[--button-glow-color:hsl(var(--destructive))] bg-destructive text-destructive-foreground shadow-[var(--shadow-card)] " +
          `hover:bg-destructive/90 ${BUTTON_HOVER_GLOW_STYLES} ` +
          "active:bg-destructive/85",
        
        // 轮廓按钮：适度对比度，确保边框可见
        outline:
          "[--button-glow-color:var(--border-emphasis)] border border-input/80 bg-background/40 " +
          `hover:bg-accent/55 hover:border-border ${BUTTON_HOVER_GLOW_STYLES} ` +
          "active:bg-accent/70",
        
        // Secondary：浅底次级操作
        secondary:
          SECONDARY_CTA_VARIANT_STYLES,
        
        // 幽灵按钮：极轻的hover反馈
        ghost: 
          `[--button-glow-color:var(--brand-primary)] hover:bg-accent/55 hover:text-accent-foreground ${BUTTON_HOVER_GLOW_STYLES} ` +
          "active:bg-accent/70",

        // 图标幽灵按钮：用于列表行内轻操作（编辑/复制/置顶）
        iconGhost:
          "[--button-glow-color:var(--brand-primary)] text-muted-foreground shadow-none " +
          `hover:bg-accent/65 hover:text-foreground ${BUTTON_HOVER_GLOW_STYLES} ` +
          "active:bg-accent/75",

        // 图标危险按钮：用于删除等高风险轻操作
        iconDanger:
          "[--button-glow-color:hsl(var(--destructive))] text-muted-foreground shadow-none " +
          `hover:bg-destructive/15 hover:text-destructive ${BUTTON_HOVER_GLOW_STYLES} ` +
          "active:bg-destructive/20 focus-visible:ring-destructive/40 focus-visible:border-destructive/45",

        // 玻璃图标按钮：用于消息/会话等轻功能操作，复用全局毛玻璃定义
        iconGlass:
          "[--button-glow-color:var(--brand-primary)] bg-transparent text-muted-foreground shadow-none " +
          `hover:bg-transparent hover:text-primary ${BUTTON_HOVER_GLOW_STYLES} ` +
          "active:bg-transparent focus:bg-transparent focus:border-primary/35 focus-visible:ring-2 focus-visible:ring-ring/35 focus-visible:ring-offset-2 focus-visible:ring-offset-background",

        // 玻璃危险图标按钮：删除等高风险操作，保留危险 focus 提示
        iconGlassDanger:
          "[--button-glow-color:hsl(var(--destructive))] bg-transparent text-muted-foreground shadow-none " +
          `hover:bg-transparent hover:text-destructive ${BUTTON_HOVER_GLOW_STYLES} ` +
          "active:bg-transparent focus:bg-transparent focus:border-destructive/45 focus-visible:ring-2 focus-visible:ring-destructive/35 focus-visible:ring-offset-2 focus-visible:ring-offset-background",

        // 玻璃成功图标按钮：保存等确认操作
        iconGlassSuccess:
          "[--button-glow-color:var(--severity-low)] bg-transparent text-[color:var(--severity-low)] shadow-none " +
          `hover:bg-transparent hover:text-[color:var(--severity-low)] ${BUTTON_HOVER_GLOW_STYLES} ` +
          "active:bg-transparent focus:bg-transparent focus:border-[color:var(--severity-low)]/45 focus-visible:ring-2 focus-visible:ring-[color:var(--severity-low)]/35 focus-visible:ring-offset-2 focus-visible:ring-offset-background",

        // 图标成功按钮：用于保存等低风险确认操作
        iconSuccess:
          "[--button-glow-color:var(--severity-low)] text-[color:var(--severity-low)] shadow-none " +
          `hover:bg-[color:color-mix(in_oklab,var(--severity-low)_14%,transparent)] hover:text-[color:var(--severity-low)] ${BUTTON_HOVER_GLOW_STYLES} ` +
          "active:bg-[color:color-mix(in_oklab,var(--severity-low)_20%,transparent)]",
        
        // 链接按钮
        link: 
          "text-primary underline-offset-4 hover:underline",
      },
      size: {
        // 按钮尺寸：遵循MD圆角（12px）和最小44px高度
        default: "h-[var(--interaction-button-height-md)] px-[var(--space-5)] py-[var(--space-2)] rounded-[var(--radius-md)]",  // 44px高度
        sm: "text-token-button-sm h-[var(--interaction-button-height-sm)] px-[var(--space-3)] py-[var(--space-2)] rounded-[var(--radius-md)]", // 36px高度
        lg: "h-[var(--interaction-button-height-lg)] px-[var(--space-6)] py-[var(--space-3)] rounded-[var(--radius-md)]",              // 48px高度
        icon: "h-[var(--interaction-button-height-md)] w-[var(--interaction-button-height-md)] rounded-[var(--radius-md)]", // 标准图标按钮
        iconMd: "h-[var(--space-10)] w-[var(--space-10)] rounded-[var(--radius-pill)] p-0",    // 聊天发送/停止按钮（40px圆形）
        iconSm: "h-[var(--space-8)] w-[var(--space-8)] rounded-[var(--radius-sm)] p-0",        // 紧凑图标按钮
        iconXs: "h-[var(--space-6)] w-[var(--space-6)] rounded-[var(--radius-sm)] p-0",        // 超紧凑图标按钮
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
  tooltip?: React.ReactNode
  tooltipSide?: "top" | "right" | "bottom" | "left"
  tooltipAlign?: "start" | "center" | "end"
  tooltipSideOffset?: number
  tooltipDelayDuration?: number
  tooltipDisabled?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({
    className,
    variant,
    size,
    asChild = false,
    tooltip,
    tooltipSide = "top",
    tooltipAlign = "center",
    tooltipSideOffset,
    tooltipDelayDuration,
    tooltipDisabled = false,
    ...props
  }, ref) => {
    const Comp = asChild ? Slot : "button"
    const buttonNode = (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )

    if (!tooltip) {
      return buttonNode
    }

    return (
      <AppTooltip
        content={tooltip}
        side={tooltipSide}
        align={tooltipAlign}
        sideOffset={tooltipSideOffset}
        delayDuration={tooltipDelayDuration}
        disabled={tooltipDisabled}
      >
        {buttonNode}
      </AppTooltip>
    )
  }
)
Button.displayName = "Button"

export { Button }

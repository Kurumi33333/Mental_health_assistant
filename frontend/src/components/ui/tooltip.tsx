import * as React from "react"
import * as TooltipPrimitive from "@radix-ui/react-tooltip"

import { useMotionPreferences } from "@/hooks/useMotionPreferences"
import { cn } from "@/lib/utils"

const TOOLTIP_SIDE_OFFSET = 8

/**
 * 进场/退场动效（改编自 Aceternity `animated-tooltip` 的「弹一下」）。
 *
 * ⚠️ **这里刻意用 CSS 动画（`tailwindcss-animate`）而不是 framer-motion** —— 2026-10-11 实测：
 * 在 Radix `Portal` 里挂载的 `motion.div`，`initial`/`animate` **完全不执行**。
 * 逐帧采样证据：元素挂载后内联样式直接是 `opacity:1; transform:none`，
 * 220 帧里 `minScale=1`、`minOpacity=1`，`getAnimations()` 为空；把动效对象提到模块作用域
 * （排除「新对象身份导致跳到位」）后仍然如此。Radix 的 `Presence` 挂载路径会吃掉这次进场动画。
 * 结论：**tooltip 这类挂在 portal 上的浮层，进场一律走 CSS**。
 *
 * ⚠️ Radix 有两个打开态：`delayed-open`（悬停）与 `instant-open`（键盘聚焦 / 免延迟切换）。
 * 只写 `delayed-open` 会让键盘用户看不到进场动画 —— 两个都要覆盖。
 */
const TOOLTIP_MOTION_ENTER = [
  "data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-[state=delayed-open]:slide-in-from-bottom-1",
  "data-[state=instant-open]:animate-in data-[state=instant-open]:fade-in-0 data-[state=instant-open]:zoom-in-95 data-[state=instant-open]:slide-in-from-bottom-1",
].join(" ")

/** reduced motion：只留淡入，去掉缩放与位移 */
const TOOLTIP_MOTION_ENTER_REDUCED = [
  "data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0",
  "data-[state=instant-open]:animate-in data-[state=instant-open]:fade-in-0",
].join(" ")

/** 退场交给 CSS，Radix 的 `Presence` 会等这段动画播完再卸载 */
const TOOLTIP_MOTION_EXIT =
  "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"

type TooltipSide = React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>["side"]
type TooltipAlign = React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>["align"]

interface AppTooltipProviderProps {
  children: React.ReactNode
  delayDuration?: number
  skipDelayDuration?: number
}

export function AppTooltipProvider({
  children,
  delayDuration = 260,
  skipDelayDuration = 120,
}: AppTooltipProviderProps) {
  return (
    <TooltipPrimitive.Provider delayDuration={delayDuration} skipDelayDuration={skipDelayDuration}>
      {children}
    </TooltipPrimitive.Provider>
  )
}

interface AppTooltipProps {
  children: React.ReactElement
  content?: React.ReactNode
  side?: TooltipSide
  align?: TooltipAlign
  sideOffset?: number
  delayDuration?: number
  className?: string
  disabled?: boolean
}

/**
 * 应用统一 Tooltip（Radix 外壳 + 「弹一下」进场）。
 *
 * 相对 Aceternity `animated-tooltip` 的取舍：
 * - **保留 Radix 的 a11y 与定位**（`role="tooltip"`、`aria-describedby`、Esc / 失焦收起、floating-ui 定位），
 *   只取它的**进场动效**，不取它的头像列 + 鼠标跟随倾斜（那是头像墙的专属交互，与通用 tooltip 语义不符）。
 * - 进场 = 淡入 + 轻微放大 + 上滑（对应原版的 `opacity/y/scale`），但幅度收敛到项目调性。
 * - reduced motion 下退化为纯淡入。
 */
export function AppTooltip({
  children,
  content,
  side = "top",
  align = "center",
  sideOffset = TOOLTIP_SIDE_OFFSET,
  delayDuration,
  className,
  disabled = false,
}: AppTooltipProps) {
  // ⚠️ hooks 必须在下面的提前 return 之前
  const { prefersReducedMotion } = useMotionPreferences()

  if (!content || disabled) {
    return children
  }

  return (
    <TooltipPrimitive.Root delayDuration={delayDuration}>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          align={align}
          sideOffset={sideOffset}
          className={cn(
            "z-[9999] w-max max-w-[min(260px,76vw)] select-none rounded-[var(--radius-sm)] border bg-popover px-[var(--space-3)] py-[var(--space-2)] text-token-meta font-medium leading-[1.4] text-[color:var(--text-primary)] shadow-md",
            prefersReducedMotion ? TOOLTIP_MOTION_ENTER_REDUCED : TOOLTIP_MOTION_ENTER,
            TOOLTIP_MOTION_EXIT,
            className
          )}
        >
          {content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}

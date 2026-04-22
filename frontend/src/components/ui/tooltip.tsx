import * as React from "react"
import * as TooltipPrimitive from "@radix-ui/react-tooltip"

import { cn } from "@/lib/utils"

const TOOLTIP_SIDE_OFFSET = 8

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
            "z-[9999] w-max max-w-[min(260px,76vw)] select-none rounded-[var(--radius-sm)] border border-[color:var(--tooltip-glass-border)] bg-[color:var(--tooltip-glass-bg)] px-[var(--space-3)] py-[var(--space-2)] text-token-meta font-medium leading-[1.4] text-[color:var(--text-primary)] shadow-none",
            "data-[state=delayed-open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=delayed-open]:fade-in-0",
            className
          )}
          style={{
            backdropFilter: "var(--tooltip-glass-blur)",
            WebkitBackdropFilter: "var(--tooltip-glass-blur)",
          }}
        >
          {content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}

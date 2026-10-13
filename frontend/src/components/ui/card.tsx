import * as React from "react"

import { cn } from "@/lib/utils"

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      /*
       * 基础阴影用 `shadow-soft`（`--shadow-soft` = `0 8px 24px rgba(101,94,85,.12)`）。
       *
       * 这里原来是 Tailwind 默认的 `shadow-sm`。⚠️ 它不是「未定义」——
       * `tailwind.config.js` 的 `boxShadow` 写在 **`theme.extend`** 里（不是覆盖），
       * 所以默认档位依然存在，实测计算值是 `rgba(0,0,0,.05) 0 1px 2px`：
       * **确实有阴影，但只有 5% 黑、1px 偏移，肉眼几乎看不见**，
       * 于是所有卡片看起来都是「平贴」的。
       *
       * 换成 token 化的暖灰阴影后卡片有了真实的层次；色相偏暖（#655E55）
       * 与「暖纸」底色同族，不会像纯黑阴影那样发脏。
       * 更强的 `shadow-card` / `shadow-card-hover` 仍留给需要突出的英雄卡与 hover 态。
       */
      "rounded-[var(--radius-xl)] border bg-card text-foreground shadow-soft",
      className
    )}
    {...props}
  />
))
Card.displayName = "Card"

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5 p-5", className)}
    {...props}
  />
))
CardHeader.displayName = "CardHeader"

const CardTitle = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("font-semibold leading-none tracking-tight", className)}
    {...props}
  />
))
CardTitle.displayName = "CardTitle"

const CardDescription = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("text-token-body-sm text-muted-foreground", className)}
    {...props}
  />
))
CardDescription.displayName = "CardDescription"

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />
))
CardContent.displayName = "CardContent"

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center p-6 pt-0", className)}
    {...props}
  />
))
CardFooter.displayName = "CardFooter"

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent }

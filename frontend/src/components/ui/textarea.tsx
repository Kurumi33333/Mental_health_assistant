import * as React from "react"

import { cn } from "@/lib/utils"

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[80px] w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white/60 dark:bg-white/[0.04] px-4 py-3 text-[15px] text-foreground transition-colors duration-200",
          "placeholder:text-black/35 dark:placeholder:text-white/35",
          "focus-visible:outline-none focus-visible:border-primary/40",
          "disabled:cursor-not-allowed disabled:opacity-40",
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

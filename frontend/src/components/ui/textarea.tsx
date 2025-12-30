import * as React from "react"

import { cn } from "@/lib/utils"

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[80px] w-full rounded-xl border border-white/[0.10] bg-white/[0.04] px-4 py-3 text-[15px] text-white/90 transition-colors duration-200",
          "placeholder:text-white/40",
          "focus-visible:outline-none focus-visible:border-white/[0.30]",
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

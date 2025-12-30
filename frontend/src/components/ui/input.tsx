import * as React from "react"

import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-xl border border-white/[0.10] bg-white/[0.04] px-4 py-2 text-[15px] text-white/90 transition-colors duration-200",
          "file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-white/90",
          "placeholder:text-white/40",
          "focus-visible:outline-none focus-visible:border-white/[0.30]",
          "disabled:cursor-not-allowed disabled:opacity-40",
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

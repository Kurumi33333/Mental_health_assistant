import * as React from "react"

import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white/60 dark:bg-white/[0.06] backdrop-blur-sm px-4 py-2 text-[15px] text-foreground transition-all duration-200",
          "file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
          "placeholder:text-black/35 dark:placeholder:text-white/35",
          "focus-visible:outline-none focus-visible:border-primary/40 focus-visible:bg-white/80 dark:focus-visible:bg-white/[0.08] focus-visible:ring-1 focus-visible:ring-primary/15",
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

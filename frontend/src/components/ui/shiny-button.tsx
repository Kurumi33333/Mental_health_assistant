import React from "react"
import { motion, type MotionProps } from "motion/react"

import { cn } from "@/lib/utils"

const animationProps: MotionProps = {
  initial: { "--x": "100%", scale: 0.8 },
  animate: { "--x": "-100%", scale: 1 },
  whileTap: { scale: 0.95 },
  transition: {
    repeat: Infinity,
    repeatType: "loop",
    repeatDelay: 1,
    type: "spring",
    stiffness: 20,
    damping: 15,
    mass: 2,
    scale: {
      type: "spring",
      stiffness: 200,
      damping: 5,
      mass: 0.5,
    },
  },
}

interface ShinyButtonProps
  extends
    Omit<React.HTMLAttributes<HTMLElement>, keyof MotionProps>,
    MotionProps {
  children: React.ReactNode
  className?: string
}

export const ShinyButton = React.forwardRef<
  HTMLButtonElement,
  ShinyButtonProps
>(({ children, className, ...props }, ref) => {
  return (
    <motion.button
      ref={ref}
      className={cn(
        "relative cursor-pointer overflow-hidden rounded-lg border border-[color:var(--sidebar-active)] bg-[color:var(--sidebar-active)] px-6 py-2 font-medium text-[color:var(--text-primary)] shadow-sm backdrop-blur-xl transition-[background-color,border-color,box-shadow,transform] motion-duration-normal ease-in-out hover:border-[color:var(--accent-hover)] hover:bg-[color:var(--accent-hover)] hover:shadow active:scale-[0.98]",
        className
      )}
      {...animationProps}
      {...props}
    >
      <span
        className="relative z-10 block size-full text-token-body-sm tracking-wide text-[color:var(--text-primary)]"
        style={{
          maskImage:
            "linear-gradient(-75deg,var(--text-primary) calc(var(--x) + 20%),transparent calc(var(--x) + 30%),var(--text-primary) calc(var(--x) + 100%))",
        }}
      >
        {children}
      </span>
      <span
        style={{
          mask: "linear-gradient(rgb(0,0,0), rgb(0,0,0)) content-box exclude,linear-gradient(rgb(0,0,0), rgb(0,0,0))",
          WebkitMask:
            "linear-gradient(rgb(0,0,0), rgb(0,0,0)) content-box exclude,linear-gradient(rgb(0,0,0), rgb(0,0,0))",
          backgroundImage:
            "linear-gradient(-75deg,hsl(var(--primary-foreground)/0.08) calc(var(--x)+20%),hsl(var(--primary-foreground)/0.24) calc(var(--x)+25%),hsl(var(--primary-foreground)/0.08) calc(var(--x)+100%))",
        }}
        className="absolute inset-0 z-0 block rounded-[inherit] p-px"
      />
    </motion.button>
  )
})

ShinyButton.displayName = "ShinyButton"

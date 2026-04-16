"use client";
import { cn } from "@/lib/utils";
import React from "react";
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { FRAMER_MOTION } from '@/lib/motion-config';

interface AuroraBackgroundProps extends React.HTMLProps<HTMLDivElement> {
  children?: ReactNode;
  showRadialGradient?: boolean;
}

export const AuroraBackground = ({
  className,
  children,
  showRadialGradient = true,
  ...props
}: AuroraBackgroundProps) => {
  return (
    <div
      className={cn(
        "relative flex h-[100vh] flex-col items-center justify-center bg-background transition-colors motion-duration-normal",
        className
      )}
      {...props}
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* 薄荷/青色光斑 */}
        <motion.div
           initial={{ opacity: 0.4, scale: 0.8 }}
           animate={{ 
             opacity: [0.4, 0.6, 0.4], 
             scale: [0.8, 1.1, 0.8],
             rotate: [0, 10, -10, 0]
           }}
           transition={{ 
             duration: FRAMER_MOTION.aurora.primary.duration,
             repeat: Infinity, 
             ease: FRAMER_MOTION.aurora.primary.ease,
           }}
           className="aurora-blob aurora-blob-primary absolute -left-[10%] -top-[20%] h-[60%] w-[60%]"
        />
        {/* 粉色光斑 */}
        <motion.div
           initial={{ opacity: 0.3, scale: 0.8 }}
           animate={{ 
             opacity: [0.3, 0.5, 0.3], 
             scale: [0.8, 1.2, 0.8],
             x: [0, 50, 0]
           }}
           transition={{ 
             duration: FRAMER_MOTION.aurora.secondary.duration,
             repeat: Infinity, 
             ease: FRAMER_MOTION.aurora.secondary.ease,
           }}
           className="aurora-blob aurora-blob-secondary absolute right-[0%] top-[20%] h-[60%] w-[45%]"
        />
        {/* 薰衣草/紫色光斑 */}
        <motion.div
           initial={{ opacity: 0.2, scale: 0.9 }}
           animate={{ 
             opacity: [0.2, 0.35, 0.2], 
             scale: [0.9, 1.1, 0.9],
             x: [0, -30, 0]
           }}
           transition={{ 
             duration: FRAMER_MOTION.aurora.tertiary.duration,
             repeat: Infinity, 
             ease: FRAMER_MOTION.aurora.tertiary.ease,
           }}
           className="aurora-blob aurora-blob-tertiary absolute bottom-[0%] left-[20%] h-[40%] w-[50%]"
        />
        {showRadialGradient ? (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,hsl(var(--background)/0.02),transparent_62%)]" />
        ) : null}
      </div>
      <div className="relative z-10 w-full h-full">{children}</div>
    </div>
  );
};


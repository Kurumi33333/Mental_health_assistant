"use client";
import { cn } from "@/lib/utils";
import React from "react";
import type { ReactNode } from "react";
import { motion } from "framer-motion";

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
        "relative flex flex-col h-[100vh] items-center justify-center bg-[#f0f4f2] dark:bg-[#0c0e12] transition-colors duration-300",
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
             duration: 10, 
             repeat: Infinity, 
             ease: "linear" 
           }}
           className="absolute -top-[20%] -left-[10%] w-[60%] h-[60%] bg-[#b8e6d0]/30 dark:bg-[#3da58a]/20 blur-[150px] rounded-full"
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
             duration: 15, 
             repeat: Infinity, 
             ease: "easeInOut" 
           }}
           className="absolute top-[20%] right-[0%] w-[45%] h-[60%] bg-[#f5cdd8]/25 dark:bg-[#6366f1]/12 blur-[120px] rounded-full"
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
             duration: 12, 
             repeat: Infinity, 
             ease: "easeInOut" 
           }}
           className="absolute bottom-[0%] left-[20%] w-[50%] h-[40%] bg-[#d4c5f0]/20 dark:bg-[#a78bfa]/10 blur-[130px] rounded-full"
        />
      </div>
      <div className="relative z-10 w-full h-full">{children}</div>
    </div>
  );
};

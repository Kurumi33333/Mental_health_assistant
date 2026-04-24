import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { FRAMER_MOTION } from '@/lib/motion-config';

interface PageEntranceProps {
    children: ReactNode;
    className?: string;
    speed?: 'normal' | 'slow' | 'fast';
}

/**
 * 页面入口统一动画容器
 * 封装了全局的滑入 + 淡入逻辑
 */
export function PageEntrance({
    children,
    className,
    speed = 'normal'
}: PageEntranceProps) {
    const containerVariants = {
        fast: FRAMER_MOTION.page.container,
        normal: FRAMER_MOTION.page.container,
        slow: {
            ...FRAMER_MOTION.page.container,
            visible: {
                ...FRAMER_MOTION.page.container.visible,
                transition: {
                    ...FRAMER_MOTION.page.container.visible.transition,
                    staggerChildren: 0.11,
                    delayChildren: 0.06,
                },
            },
        },
    };

    return (
        <motion.div
            variants={containerVariants[speed]}
            initial="hidden"
            animate="visible"
            className={cn("w-full", className)}
        >
            {children}
        </motion.div>
    );
}

interface EntrancePartProps {
    children: ReactNode;
    delay: number;
    className?: string;
    type?: 'slide' | 'fade' | 'zoom';
}

/**
 * 页面分段入场组件
 * 用于实现 Staggered (阶梯式) 入场效果
 */
export function EntrancePart({
    children,
    delay,
    className,
    type = 'slide'
}: EntrancePartProps) {
    const variants = {
        slide: FRAMER_MOTION.page.item.slide,
        fade: FRAMER_MOTION.page.item.fade,
        zoom: FRAMER_MOTION.page.item.zoom,
    };

    return (
        <motion.div
            variants={variants[type]}
            custom={delay}
            initial="hidden"
            animate="visible"
            className={cn("w-full", className)}
            transition={{
                ...variants[type].visible.transition,
                delay: delay / FRAMER_MOTION.time.msPerSecond,
            }}
        >
            {children}
        </motion.div>
    );
}

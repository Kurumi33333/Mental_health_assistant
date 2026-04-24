import { type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { FRAMER_MOTION } from '@/lib/motion-config';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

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
    const { prefersReducedMotion, allowStaggerMotion } = useMotionPreferences();

    const sequence = FRAMER_MOTION.page.sequence[speed];
    const containerVariants = {
        hidden: prefersReducedMotion ? FRAMER_MOTION.reducedMotion.page.container.hidden : FRAMER_MOTION.page.container.hidden,
        visible: {
            ...(prefersReducedMotion ? FRAMER_MOTION.reducedMotion.page.container.visible : FRAMER_MOTION.page.container.visible),
            transition: {
                ...(prefersReducedMotion
                    ? FRAMER_MOTION.reducedMotion.page.container.visible.transition
                    : FRAMER_MOTION.page.container.visible.transition),
                staggerChildren: allowStaggerMotion ? sequence.staggerChildren : 0,
                delayChildren: allowStaggerMotion ? sequence.delayChildren : 0,
            },
        },
    };

    return (
        <motion.div
            variants={containerVariants}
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
    const { prefersReducedMotion, allowStaggerMotion } = useMotionPreferences();

    const variants = {
        slide: FRAMER_MOTION.page.item.slide,
        fade: FRAMER_MOTION.page.item.fade,
        zoom: FRAMER_MOTION.page.item.zoom,
    };

    const selectedVariant = prefersReducedMotion ? FRAMER_MOTION.reducedMotion.page.item : variants[type];

    return (
        <motion.div
            variants={selectedVariant}
            custom={delay}
            initial="hidden"
            animate="visible"
            className={cn("w-full", className)}
            transition={{
                ...selectedVariant.visible.transition,
                delay: allowStaggerMotion ? delay / FRAMER_MOTION.time.msPerSecond : 0,
            }}
        >
            {children}
        </motion.div>
    );
}

interface RevealListProps {
    children: ReactNode;
    className?: string;
    isFetching?: boolean;
}

/**
 * 统一列表 reveal 容器。
 *
 * 规则：
 * 1. 当前挂载周期只完整播放一次 stagger reveal。
 * 2. 同一路由内的 refetch / 筛选 / 分页只做容器级轻量 opacity 恢复。
 */
export function RevealList({ children, className, isFetching = false }: RevealListProps) {
    const { prefersReducedMotion } = useMotionPreferences();

    const baseVariants = prefersReducedMotion
        ? FRAMER_MOTION.reducedMotion.list.container
        : FRAMER_MOTION.listReveal.firstMount.container;

    return (
        <motion.div
            variants={baseVariants}
            initial="hidden"
            animate={isFetching ? FRAMER_MOTION.listReveal.refresh.animate : 'visible'}
            transition={isFetching ? FRAMER_MOTION.listReveal.refresh.transition : undefined}
            className={cn(
                'transition-opacity motion-duration-normal motion-ease-out',
                isFetching ? 'pointer-events-none opacity-50' : 'opacity-100',
                className,
            )}
        >
            {children}
        </motion.div>
    );
}

interface RevealListItemProps {
    children: ReactNode;
    className?: string;
    emphasis?: boolean;
}

export function RevealListItem({ children, className, emphasis = false }: RevealListItemProps) {
    const { prefersReducedMotion } = useMotionPreferences();

    const variants = prefersReducedMotion
        ? FRAMER_MOTION.reducedMotion.list.item
        : emphasis
            ? FRAMER_MOTION.listReveal.firstMount.emphasisItem
            : FRAMER_MOTION.listReveal.firstMount.item;

    return (
        <motion.div variants={variants} className={cn('w-full', className)}>
            {children}
        </motion.div>
    );
}

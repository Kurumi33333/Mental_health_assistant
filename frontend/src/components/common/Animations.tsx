import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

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
    const durations = {
        fast: 'duration-300',
        normal: 'duration-700',
        slow: 'duration-1000'
    };

    return (
        <div className={cn(
            "animate-in fade-in slide-in-from-bottom-4 ease-out fill-mode-both",
            durations[speed],
            className
        )}>
            {children}
        </div>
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
    const animations = {
        slide: "animate-in fade-in slide-in-from-bottom-4",
        fade: "animate-in fade-in",
        zoom: "animate-in fade-in zoom-in-95"
    };

    return (
        <div
            className={cn(animations[type], "fill-mode-both duration-700", className)}
            style={{ animationDelay: `${delay}ms` }}
        >
            {children}
        </div>
    );
}

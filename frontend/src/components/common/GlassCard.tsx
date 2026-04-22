import type { ReactNode } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { MOTION_FOUNDATION } from '@/lib/motion-config';

interface GlassCardProps {
    children: ReactNode;
    title?: ReactNode;
    description?: string;
    className?: string;
    headerClassName?: string;
    contentClassName?: string;
    hover?: boolean;
}

/**
 * 统一的玻璃拟态卡片组件
 * 强制 flex flex-col 以支持内部元素(如按钮)对齐至底部
 */
export function GlassCard({
    children,
    title,
    description,
    className,
    headerClassName,
    contentClassName,
    hover = true
}: GlassCardProps) {
    return (
        <Card className={cn(
            "glass-card rounded-[var(--radius-xl)] border-border/70 overflow-hidden flex flex-col",
            hover && [
              'group',
              MOTION_FOUNDATION.css.hover.card.className,
              'hover:bg-[var(--glass-bg-hover)] hover:border-primary/30 hover:shadow-[var(--shadow-card-hover)]',
              MOTION_FOUNDATION.css.hover.card.hover,
              MOTION_FOUNDATION.css.hover.card.active,
            ],
            className
        )}>
            {(title || description) && (
                <CardHeader className={cn("pb-4", headerClassName)}>
                    {title && <CardTitle className="text-lg font-semibold tracking-tight">{title}</CardTitle>}
                    {description && <CardDescription className="text-token-body-sm leading-relaxed">{description}</CardDescription>}
                </CardHeader>
            )}
            <CardContent className={cn("flex-1 flex flex-col", contentClassName)}>
                {children}
            </CardContent>
        </Card>
    );
}

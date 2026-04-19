import type { ReactNode } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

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
    // 兼容现有调用方参数；当前阶段不启用交互增强样式。
    void hover;
    return (
        <Card className={cn(
            "glass-card rounded-[var(--radius-xl)] border-border/70 overflow-hidden flex flex-col",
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

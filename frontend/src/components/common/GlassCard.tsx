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
    return (
        <Card className={cn(
            "glass-card border-black/[0.08] dark:border-white/[0.12] rounded-2xl overflow-hidden shadow-sm flex flex-col",
            hover && "glass-card-interactive",
            className
        )}>
            {(title || description) && (
                <CardHeader className={cn("pb-4", headerClassName)}>
                    {title && <CardTitle className="text-lg font-semibold tracking-tight">{title}</CardTitle>}
                    {description && <CardDescription className="text-sm leading-relaxed">{description}</CardDescription>}
                </CardHeader>
            )}
            <CardContent className={cn("flex-1 flex flex-col", contentClassName)}>
                {children}
            </CardContent>
        </Card>
    );
}

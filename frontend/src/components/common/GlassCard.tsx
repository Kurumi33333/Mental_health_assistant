import type { HTMLAttributes, ReactNode } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface GlassCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
    children: ReactNode;
    title?: ReactNode;
    description?: string;
    className?: string;
    headerClassName?: string;
    contentClassName?: string;
    hover?: boolean;
    edgeHighlight?: boolean;
}

export function GlassCard({
    children,
    title,
    description,
    className,
    headerClassName,
    contentClassName,
    hover = true,
    ...props
}: GlassCardProps) {
    return (
        <Card className={cn(
            "rounded-[var(--radius-xl)] overflow-hidden flex flex-col",
            hover && "transition-shadow hover:shadow-md",
            className
        )} {...props}>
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

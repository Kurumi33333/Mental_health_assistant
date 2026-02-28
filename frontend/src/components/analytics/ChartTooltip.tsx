/**
 * 图表 Tooltip 统一容器
 * 使用通用TooltipBox组件，保持一致的视觉风格
 */
import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { TooltipBox } from '@/components/common/TooltipBox';

interface TooltipContainerProps {
    children: ReactNode;
    className?: string;
}

/**
 * 统一的图表悬停卡片容器
 * @deprecated 建议使用 TooltipBox 替代，保持设计系统一致性
 */
export function TooltipContainer({ children, className }: TooltipContainerProps) {
    return (
        <TooltipBox className={cn("min-w-[140px] animate-in fade-in duration-200", className)}>
            {children}
        </TooltipBox>
    );
}

interface ChartTooltipProps {
    active?: boolean;
    payload?: any[];
    label?: string;
    formatter?: (value: any, name: string) => [string, string];
    labelFormatter?: (label: string) => string;
}

export function ChartTooltip({ active, payload, label, formatter, labelFormatter }: ChartTooltipProps) {
    if (!active || !payload || payload.length === 0) {
        return null;
    }

    const formattedLabel = labelFormatter ? labelFormatter(label || '') : label;

    return (
        <TooltipContainer className="min-w-[150px]">
            <p className="text-sm font-medium text-foreground mb-2 px-1">
                {formattedLabel}
            </p>
            <div className="space-y-1">
                {payload.map((entry: any, index: number) => {
                    const name = entry.name;
                    const value = entry.value;
                    const color = entry.color;
                    // Get formatted value and name if formatter exists
                    const [formattedValue, formattedName] = formatter
                        ? formatter(value, name)
                        : [value, name];

                    return (
                        <div key={index} className="flex items-center justify-between gap-4 text-xs px-1 py-0.5 rounded-md hover:bg-black/[0.03] dark:hover:bg-white/[0.03]">
                            <div className="flex items-center gap-2">
                                <div
                                    className="w-2 h-2 rounded-full ring-1 ring-white/20"
                                    style={{ backgroundColor: color }}
                                />
                                <span className="text-muted-foreground">{formattedName}:</span>
                            </div>
                            <span className="font-semibold text-foreground font-mono">
                                {formattedValue}
                            </span>
                        </div>
                    );
                })}
            </div>
        </TooltipContainer>
    );
}

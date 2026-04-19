import { cn } from '@/lib/utils';
import { BORDER_RADIUS, TRANSITIONS } from '@/lib/design-system';
import { memo, type FocusEvent, type MouseEvent } from 'react';
import { Button } from '@/components/ui/button';

interface HeatmapCellProps {
  date: string;
  color: string;
  hasData: boolean;
  intensityLabel: string;
  isToday?: boolean;
  onHover: (event: MouseEvent<HTMLButtonElement>) => void;
  onLeave: () => void;
  onSelect: (event: MouseEvent<HTMLButtonElement>) => void;
  onFocusSelect: (event: FocusEvent<HTMLButtonElement>) => void;
  className?: string;
  inMonth?: boolean;
}

/**
 * 优化后的热力图格点组件
 * 
 * 改进点：
 * 1. 使用 React.memo 减少 42 个格子在大图表中的冗余渲染
 * 2. 引入设计系统中的 BORDER_RADIUS 和 TRANSITIONS 变量
 * 3. 增强了对非当月格子的视觉处理 (inMonth)
 * 4. 优化了交互曲线，使其符合心理健康产品的温和感
 */
export const HeatmapCell = memo(({
  date,
  color,
  hasData,
  intensityLabel,
  isToday = false,
  onHover,
  onLeave,
  onSelect,
  onFocusSelect,
  className,
  inMonth = true,
}: HeatmapCellProps) => {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={`${date}${isToday ? '（今天）' : ''} ${hasData ? intensityLabel : '无数据'}`}
      data-tooltip={`${date} ${hasData ? intensityLabel : '无数据'}`}
      onMouseEnter={onHover}
      onFocus={onFocusSelect}
      onClick={onSelect}
      onMouseLeave={onLeave}
      onBlur={onLeave}
      disabled={!inMonth}
      className={cn(
        'h-8 w-8 border border-border/50 p-0 outline-none',
        inMonth ? 'cursor-pointer' : 'opacity-10 cursor-default',
        inMonth && hasData && 'hover:scale-110 hover:ring-2 hover:ring-primary/35 hover:ring-offset-1 hover:ring-offset-background hover:z-10',
        inMonth && !hasData && 'hover:scale-105 hover:border-primary/40 hover:bg-muted/55',
        isToday && inMonth && 'border-primary/80 ring-1 ring-primary/35',
        'focus-visible:ring-2 focus-visible:ring-primary/35 focus-visible:z-10',
        !hasData && 'opacity-70',
        className
      )}
      style={{ 
        backgroundColor: color,
        borderRadius: BORDER_RADIUS.xs,
        transitionProperty: 'transform, opacity, box-shadow, background-color, border-color',
        transitionDuration: TRANSITIONS.default,
        transitionTimingFunction: TRANSITIONS.ease
      }}
    />
  );
});

HeatmapCell.displayName = 'HeatmapCell';

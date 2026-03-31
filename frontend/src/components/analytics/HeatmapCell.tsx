import { cn } from '@/lib/utils';
import type { FocusEvent, MouseEvent } from 'react';

interface HeatmapCellProps {
  date: string;
  color: string;
  hasData: boolean;
  intensityLabel: string;
  onHover: (event: MouseEvent<HTMLButtonElement>) => void;
  onLeave: () => void;
  onSelect: (event: MouseEvent<HTMLButtonElement>) => void;
  onFocusSelect: (event: FocusEvent<HTMLButtonElement>) => void;
  className?: string;
}

export function HeatmapCell({
  date,
  color,
  hasData,
  intensityLabel,
  onHover,
  onLeave,
  onSelect,
  onFocusSelect,
  className,
}: HeatmapCellProps) {
  return (
    <button
      type="button"
      aria-label={`${date} ${hasData ? intensityLabel : '无数据'}`}
      title={`${date} ${hasData ? intensityLabel : '无数据'}`}
      onMouseEnter={onHover}
      onFocus={onFocusSelect}
      onClick={onSelect}
      onMouseLeave={onLeave}
      onBlur={onLeave}
      className={cn(
        'h-8 w-8 rounded-md border border-black/5 transition-transform duration-150',
        'hover:scale-[1.06] focus-visible:scale-[1.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35',
        !hasData && 'opacity-75',
        className
      )}
      style={{ backgroundColor: color }}
    />
  );
}

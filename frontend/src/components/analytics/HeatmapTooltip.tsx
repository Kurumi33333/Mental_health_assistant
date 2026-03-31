import { TooltipBox, TooltipDataRow, TooltipTitle } from '@/components/common/TooltipBox';

interface HeatmapTooltipProps {
  dateText: string;
  scoreText: string;
  levelText: string;
  visible: boolean;
  x: number;
  y: number;
}

export function HeatmapTooltip({ dateText, scoreText, levelText, visible, x, y }: HeatmapTooltipProps) {
  if (!visible) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed z-50"
      style={{ left: x + 12, top: y - 10, transform: 'translateY(-100%)' }}
      role="status"
      aria-live="polite"
    >
      <TooltipBox className="min-w-[170px]">
        <TooltipTitle title={dateText} />
        <div className="space-y-1.5">
          <TooltipDataRow label="分数" value={scoreText} highlight />
          <TooltipDataRow label="强度" value={levelText} />
        </div>
      </TooltipBox>
    </div>
  );
}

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

  const tooltipWidth = 190;
  const horizontalGap = 12;
  const minX = 8;
  const maxX = Math.max(minX, window.innerWidth - tooltipWidth - 8);
  const clampedLeft = Math.min(Math.max(x + horizontalGap, minX), maxX);
  const clampedTop = Math.max(y - 10, 24);

  return (
    <div
      className="pointer-events-none fixed z-50"
      style={{ left: clampedLeft, top: clampedTop, transform: 'translateY(-100%)' }}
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

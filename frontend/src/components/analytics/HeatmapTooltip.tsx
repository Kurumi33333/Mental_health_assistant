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

  const edgePadding = 8;
  const horizontalGap = 12;
  const verticalGap = 10;
  const estimatedTooltipWidth = 220;
  const estimatedTooltipHeight = 104;
  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 0;
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 0;
  const minX = edgePadding;
  const maxX = viewportWidth > 0
    ? Math.max(minX, viewportWidth - estimatedTooltipWidth - edgePadding)
    : minX;
  const clampedLeft = Math.min(Math.max(x + horizontalGap, minX), maxX);

  const canPlaceAbove = viewportHeight > 0
    ? y - verticalGap - estimatedTooltipHeight >= edgePadding
    : true;
  const canPlaceBelow = viewportHeight > 0
    ? y + verticalGap + estimatedTooltipHeight <= viewportHeight - edgePadding
    : false;
  const placeAbove = canPlaceAbove || !canPlaceBelow;
  const anchorTop = placeAbove ? y - verticalGap : y + verticalGap;
  const clampedTop = viewportHeight > 0
    ? placeAbove
      ? Math.max(anchorTop, edgePadding + estimatedTooltipHeight)
      : Math.min(anchorTop, viewportHeight - edgePadding - estimatedTooltipHeight)
    : anchorTop;
  const translateY = placeAbove ? '-100%' : '0%';

  return (
    <div
      className="pointer-events-none fixed z-50"
      style={{ left: clampedLeft, top: clampedTop, transform: `translateY(${translateY})` }}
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

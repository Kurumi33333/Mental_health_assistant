import { AnimatePresence, motion } from 'framer-motion';
import { TOKENS } from '@/generated/tokens';
import { TooltipBox, TooltipDataRow, TooltipTitle } from '@/components/common/TooltipBox';
import { useEntranceFade } from '@/hooks/useMotionPreferences';

const EDGE_PADDING = Number.parseFloat(TOKENS.shared['space-2']);
const HORIZONTAL_GAP = Number.parseFloat(TOKENS.shared['space-3']);
const VERTICAL_GAP = Number.parseFloat(TOKENS.shared['space-2']) + Number.parseFloat(TOKENS.shared['space-1']) / 2;
const ESTIMATED_TOOLTIP_WIDTH = Number.parseFloat(TOKENS.shared['space-10']) * 4 + Number.parseFloat(TOKENS.shared['space-5']);
const ESTIMATED_TOOLTIP_HEIGHT = Number.parseFloat(TOKENS.shared['space-10']) * 2 + Number.parseFloat(TOKENS.shared['space-6']);

interface HeatmapTooltipProps {
  dateText: string;
  scoreText: string;
  levelText: string;
  visible: boolean;
  x: number;
  y: number;
}

export function HeatmapTooltip({ dateText, scoreText, levelText, visible, x, y }: HeatmapTooltipProps) {
  const fadePreset = useEntranceFade();

  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 0;
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 0;
  const minX = EDGE_PADDING;
  const maxX = viewportWidth > 0
    ? Math.max(minX, viewportWidth - ESTIMATED_TOOLTIP_WIDTH - EDGE_PADDING)
    : minX;
  const clampedLeft = Math.min(Math.max(x + HORIZONTAL_GAP, minX), maxX);

  const canPlaceAbove = viewportHeight > 0
    ? y - VERTICAL_GAP - ESTIMATED_TOOLTIP_HEIGHT >= EDGE_PADDING
    : true;
  const canPlaceBelow = viewportHeight > 0
    ? y + VERTICAL_GAP + ESTIMATED_TOOLTIP_HEIGHT <= viewportHeight - EDGE_PADDING
    : false;
  const placeAbove = canPlaceAbove || !canPlaceBelow;
  const anchorTop = placeAbove ? y - VERTICAL_GAP : y + VERTICAL_GAP;
  const clampedTop = viewportHeight > 0
    ? placeAbove
      ? Math.max(anchorTop, EDGE_PADDING + ESTIMATED_TOOLTIP_HEIGHT)
      : Math.min(anchorTop, viewportHeight - EDGE_PADDING - ESTIMATED_TOOLTIP_HEIGHT)
    : anchorTop;
  const translateY = placeAbove ? '-100%' : '0%';

  // 原本是 `if (!visible) return null`，浮层直接闪现/闪没。
  // 改成 AnimatePresence + 统一的淡入淡出预设（`useEntranceFade`）。
  //
  // ⚠️ 两个刻意的选择：
  // 1. 预设**只动 opacity**，不会覆盖下面 `style` 里的 `transform: translateY(...)`
  //    —— 换成带 `y` 位移的预设会把浮层的定位算坏。
  // 2. `key` 固定为常量。若拿 `dateText` 当 key，鼠标在格子上划过去时每一格都会
  //    重播一次退场/入场，浮层会闪成一片。
  //
  // ⚠️ 本浮层是 `position: fixed` 且**不在 Portal 里**（祖先链上也没有带 opacity 的
  //    动画容器），所以 framer 在这里是安全的；portal 浮层另见 §Q 的约束。
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="heatmap-tooltip"
          className="pointer-events-none fixed z-50"
          style={{ left: clampedLeft, top: clampedTop, transform: `translateY(${translateY})` }}
          role="status"
          aria-live="polite"
          {...fadePreset}
        >
          <TooltipBox className="min-w-[calc(var(--space-10)*4+var(--space-1)*2+var(--space-3))]">
            <TooltipTitle title={dateText} />
            <div className="space-y-1.5">
              <TooltipDataRow label="分数" value={scoreText} highlight />
              <TooltipDataRow label="强度" value={levelText} />
            </div>
          </TooltipBox>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

import { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import type { TrendDataPoint } from '@/types/analytics';
import { BaseChart } from './BaseChart';
import { HeatmapCell } from './HeatmapCell';
import { HeatmapLegend } from './HeatmapLegend';
import { HeatmapTooltip } from './HeatmapTooltip';
import { HEATMAP_CONFIG, getHeatmapLevelByScore } from '@/lib/analytics-config';
import { Button } from '@/components/ui/button';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { BORDER_RADIUS, SHADOWS } from '@/lib/design-system';
import { cn } from '@/lib/utils';

interface EmotionHeatmapProps {
  data: TrendDataPoint[];
  days?: number;
  isLoading?: boolean;
  className?: string;
}

interface DayCell {
  dateKey: string;
  displayDate: string;
  score: number | null;
  level: string;
  color: string;
  inMonth: boolean;
  isToday: boolean;
}

interface HoverState {
  x: number;
  y: number;
  cell: DayCell | null;
  visible: boolean;
}

interface DailyAggregate {
  sum: number;
  count: number;
}

interface MonthOption {
  key: string;
  year: number;
  month: number;
  label: string;
  startDate: Date;
  endDate: Date;
}

const WEEKDAY_LABELS = ['日', '一', '二', '三', '四', '五', '六'];

function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-');
  return `${y}年${Number(m)}月${Number(d)}日`;
}

function toDateKey(rawDate: string): string {
  return rawDate.length >= 10 ? rawDate.slice(0, 10) : rawDate;
}

function buildDailyScoreMap(data: TrendDataPoint[]): Map<string, number> {
  const aggregateMap = new Map<string, DailyAggregate>();

  for (const item of data) {
    if (!Number.isFinite(item.score)) continue;

    const dateKey = toDateKey(item.date);
    const current = aggregateMap.get(dateKey) ?? { sum: 0, count: 0 };

    current.sum += item.score;
    current.count += 1;
    aggregateMap.set(dateKey, current);
  }

  const result = new Map<string, number>();
  aggregateMap.forEach((value, key) => {
    if (value.count > 0) {
      result.set(key, Math.round(value.sum / value.count));
    }
  });

  return result;
}

export function EmotionHeatmap({ data, days = HEATMAP_CONFIG.defaultDays, isLoading = false, className }: EmotionHeatmapProps) {
  const [hover, setHover] = useState<HoverState>({ x: 0, y: 0, cell: null, visible: false });
  const [monthOffsetFromLatest, setMonthOffsetFromLatest] = useState(0);
  const hideTimerRef = useRef<number | null>(null);

  // 1. 数据处理逻辑持久化
  const { months, scoreMap, startDate, endDate } = useMemo(() => {
    const scoreMap = buildDailyScoreMap(data);
    const rangeEnd = new Date();
    rangeEnd.setHours(0, 0, 0, 0);
    const rangeStart = new Date(rangeEnd);
    rangeStart.setDate(rangeEnd.getDate() - (days - 1));

    const monthList: MonthOption[] = [];
    const cursor = new Date(rangeStart.getFullYear(), rangeStart.getMonth(), 1);

    while (cursor <= rangeEnd) {
      const monthStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
      const monthEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
      const boundedStart = monthStart < rangeStart ? new Date(rangeStart) : monthStart;
      const boundedEnd = monthEnd > rangeEnd ? new Date(rangeEnd) : monthEnd;

      monthList.push({
        key: `${cursor.getFullYear()}-${cursor.getMonth() + 1}`,
        year: cursor.getFullYear(),
        month: cursor.getMonth(),
        label: `${cursor.getFullYear()}年${cursor.getMonth() + 1}月`,
        startDate: boundedStart,
        endDate: boundedEnd,
      });

      cursor.setMonth(cursor.getMonth() + 1);
      cursor.setDate(1);
    }

    return { months: monthList, scoreMap, startDate: rangeStart, endDate: rangeEnd };
  }, [data, days]);

  const latestMonthIndex = months.length - 1;
  const selectedMonthIndex = latestMonthIndex < 0 ? -1 : Math.max(0, latestMonthIndex - monthOffsetFromLatest);
  const selectedMonth = selectedMonthIndex >= 0 ? months[selectedMonthIndex] : null;

  // 2. 网格生成优化
  const { cells, activeDays } = useMemo(() => {
    if (!selectedMonth) return { cells: [], activeDays: 0 };

    const firstDay = new Date(selectedMonth.year, selectedMonth.month, 1);
    const gridStart = new Date(firstDay);
    gridStart.setDate(firstDay.getDate() - firstDay.getDay());

    const allCells: DayCell[] = [];
    let countWithData = 0;
    const todayKey = formatDateKey(new Date());

    for (let i = 0; i < 42; i += 1) {
      const current = new Date(gridStart);
      current.setDate(gridStart.getDate() + i);

      const dateKey = formatDateKey(current);
      const inRange = current >= startDate && current <= endDate;
      const inMonth = current.getMonth() === selectedMonth.month;
      const rawScore = inRange ? scoreMap.get(dateKey) ?? null : null;
      const level = getHeatmapLevelByScore(rawScore);
      const isToday = inRange && inMonth && dateKey === todayKey;

      if (inMonth && rawScore !== null) countWithData += 1;

      allCells.push({
        dateKey,
        displayDate: formatDisplayDate(dateKey),
        score: rawScore,
        level: level.label,
        color: level.color,
        inMonth,
        isToday,
      });
    }

    return { cells: allCells, activeDays: countWithData };
  }, [selectedMonth, scoreMap, startDate, endDate]);

  // 3. 性能优化：持久化事件处理
  const handleCellHover = useCallback((e: React.MouseEvent<HTMLButtonElement> | React.FocusEvent<HTMLButtonElement>, cell: DayCell) => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    setHover({
      x: rect.left + rect.width / 2,
      y: rect.top,
      cell,
      visible: true
    });
  }, []);

  const handleCellLeave = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    // 延迟隐藏可避免在相邻格子移动时 tooltip 闪烁
    hideTimerRef.current = window.setTimeout(() => {
      setHover(prev => ({ ...prev, visible: false }));
      hideTimerRef.current = null;
    }, 90);
  }, []);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  return (
    <BaseChart
      title="情绪负荷热力图"
      description="基于每日交互强度的心理状态全景"
      isLoading={isLoading}
      isEmpty={months.length === 0}
      className={cn(
        "transition-[background-color,color,box-shadow]",
        className
      )}
    >
      <div className="mx-auto w-full max-w-[460px]">
        {/* 精致的控制台 */}
        <div 
          className="mb-8 p-4 flex items-center justify-between border border-border/40 bg-muted/20"
          style={{ borderRadius: BORDER_RADIUS.lg, boxShadow: SHADOWS.card.light }}
        >
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 hover:bg-background/80"
            disabled={selectedMonthIndex <= 0}
            onClick={() => setMonthOffsetFromLatest(v => Math.min(latestMonthIndex, v + 1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center gap-2 text-token-body-sm font-semibold text-foreground tracking-tight">
              <Calendar className="h-4 w-4 text-[color:var(--text-brand)] opacity-70" />
              {selectedMonth?.label ?? '-'}
            </div>
            <div className="text-token-meta font-medium text-muted-foreground uppercase tracking-widest leading-none">
              <AnimatedNumber value={activeDays} /> 日有效记录
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 hover:bg-background/80"
            disabled={selectedMonthIndex >= latestMonthIndex}
            onClick={() => setMonthOffsetFromLatest(v => Math.max(0, v - 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* 优化的网格布局 */}
        <div className="grid grid-cols-7 gap-2 justify-items-center mb-6">
          {WEEKDAY_LABELS.map(label => (
            <span key={label} className="text-token-meta font-medium text-muted-foreground uppercase">
              {label}
            </span>
          ))}
          {cells.map((cell) => (
            <HeatmapCell
              key={cell.dateKey}
              date={cell.dateKey}
              color={cell.color}
              hasData={cell.score !== null}
              intensityLabel={cell.level}
              isToday={cell.isToday}
              inMonth={cell.inMonth}
              onHover={(e) => handleCellHover(e, cell)}
              onLeave={handleCellLeave}
              onSelect={(e) => handleCellHover(e, cell)}
              onFocusSelect={(e) => handleCellHover(e, cell)}
            />
          ))}
        </div>

        {/* 增强的图例 */}
        <div className="pt-4 border-t border-border/40">
          <HeatmapLegend />
        </div>
      </div>

      <HeatmapTooltip
        visible={hover.visible && !!hover.cell}
        x={hover.x}
        y={hover.y}
        dateText={hover.cell?.displayDate ?? ''}
        scoreText={hover.cell && hover.cell.score !== null ? `${hover.cell.score} 分` : '无数据'}
        levelText={hover.cell?.score === null ? '未记录' : hover.cell?.level ?? ''}
      />
    </BaseChart>
  );
}

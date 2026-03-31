import { useMemo, useState } from 'react';
import type { TrendDataPoint } from '@/services/api';
import { BaseChart } from './BaseChart';
import { HeatmapCell } from './HeatmapCell';
import { HeatmapLegend } from './HeatmapLegend';
import { HeatmapTooltip } from './HeatmapTooltip';
import { HEATMAP_CONFIG, getHeatmapLevelByScore } from '@/lib/analytics-config';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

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
}

interface HoverState {
  x: number;
  y: number;
  cell: DayCell | null;
  visible: boolean;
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

function buildDailyScoreMap(data: TrendDataPoint[]): Map<string, number> {
  const map = new Map<string, number>();

  for (const item of data) {
    const current = map.get(item.date);
    if (current === undefined || item.score > current) {
      map.set(item.date, item.score);
    }
  }

  return map;
}

export function EmotionHeatmap({ data, days = HEATMAP_CONFIG.defaultDays, isLoading = false, className }: EmotionHeatmapProps) {
  const [hover, setHover] = useState<HoverState>({ x: 0, y: 0, cell: null, visible: false });
  const [monthOffsetFromLatest, setMonthOffsetFromLatest] = useState(0);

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

    return {
      months: monthList,
      scoreMap,
      startDate: rangeStart,
      endDate: rangeEnd,
    };
  }, [data, days]);

  const latestMonthIndex = months.length - 1;
  const selectedMonthIndex = latestMonthIndex < 0
    ? -1
    : Math.max(0, latestMonthIndex - monthOffsetFromLatest);
  const selectedMonth = selectedMonthIndex >= 0 ? months[selectedMonthIndex] : null;

  const { cells, activeDays } = useMemo(() => {
    if (!selectedMonth) {
      return { cells: [] as DayCell[], activeDays: 0 };
    }

    const firstDay = new Date(selectedMonth.year, selectedMonth.month, 1);
    const gridStart = new Date(firstDay);
    gridStart.setDate(firstDay.getDate() - firstDay.getDay());

    const allCells: DayCell[] = [];
    let countWithData = 0;

    for (let i = 0; i < 42; i += 1) {
      const current = new Date(gridStart);
      current.setDate(gridStart.getDate() + i);

      const dateKey = formatDateKey(current);
      const inRange = current >= startDate && current <= endDate;
      const inMonth = current.getMonth() === selectedMonth.month;
      const rawScore = inRange ? scoreMap.get(dateKey) ?? null : null;
      const level = getHeatmapLevelByScore(rawScore);

      if (inMonth && rawScore !== null) {
        countWithData += 1;
      }

      allCells.push({
        dateKey,
        displayDate: formatDisplayDate(dateKey),
        score: rawScore,
        level: level.label,
        color: level.color,
        inMonth,
      });
    }

    return { cells: allCells, activeDays: countWithData };
  }, [selectedMonth, scoreMap, startDate, endDate]);

  return (
    <BaseChart
      title="情绪热力图"
      description="按月查看每日情绪负担强度"
      isLoading={isLoading}
      isEmpty={months.length === 0}
      emptyText="暂无可用于热力图的数据"
      className={className}
    >
      <div className="mx-auto w-full max-w-[430px]">
        <div className="mb-4 rounded-2xl border border-border/60 bg-muted/25 px-3.5 py-3">
          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 w-8 rounded-lg p-0"
              disabled={selectedMonthIndex <= 0}
              onClick={() => setMonthOffsetFromLatest((value) => Math.min(latestMonthIndex, value + 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>

            <div className="text-center">
              <div className="text-sm font-semibold text-foreground">{selectedMonth?.label ?? '-'}</div>
              <div className="text-[11px] text-muted-foreground">
                {selectedMonth
                  ? `${formatDisplayDate(formatDateKey(selectedMonth.startDate))} - ${formatDisplayDate(formatDateKey(selectedMonth.endDate))}`
                  : '-'}
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 w-8 rounded-lg p-0"
              disabled={selectedMonthIndex >= latestMonthIndex}
              onClick={() => setMonthOffsetFromLatest((value) => Math.max(0, value - 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="mt-2 text-center text-[11px] text-muted-foreground">
            已记录天数 {activeDays} / {selectedMonth ? new Date(selectedMonth.year, selectedMonth.month + 1, 0).getDate() : 0}
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 rounded-2xl border border-border/60 bg-card/45 p-3">
          {WEEKDAY_LABELS.map((day) => (
            <div key={day} className="text-center text-[11px] font-medium text-muted-foreground/90">
              {day}
            </div>
          ))}

          {cells.map((cell) => (
            <div key={cell.dateKey} className="flex items-center justify-center">
              <HeatmapCell
                date={cell.displayDate}
                color={cell.color}
                hasData={cell.score !== null && cell.inMonth}
                intensityLabel={cell.inMonth ? cell.level : '非本月'}
                onHover={(event) => setHover({ x: event.clientX, y: event.clientY, cell, visible: true })}
                onSelect={(event) => setHover({ x: event.clientX, y: event.clientY, cell, visible: true })}
                onFocusSelect={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  setHover({ x: rect.left + rect.width / 2, y: rect.top, cell, visible: true });
                }}
                onLeave={() => setHover((prev) => ({ ...prev, visible: false }))}
                className={cell.inMonth ? '' : 'opacity-35'}
              />
            </div>
          ))}
        </div>

        <div className="mt-4">
          <HeatmapLegend compact />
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

import { useMemo, useState } from 'react';
import { CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import type { TrendDataPoint } from '@/types/analytics';
import { cn } from '@/lib/utils';
import { getHeatmapLevelByScore } from '@/lib/analytics-config';
import { MOTION_FOUNDATION } from '@/lib/motion-config';
import { GlassCard } from '@/components/common';
import { HeatmapLegend } from './HeatmapLegend';

interface EmotionHeatmapMiniCardProps {
  data: TrendDataPoint[];
  days: number;
  className?: string;
}

interface MonthOption {
  year: number;
  month: number;
  label: string;
  startDate: Date;
  endDate: Date;
}

const WEEKDAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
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

export function EmotionHeatmapMiniCard({ data, days, className }: EmotionHeatmapMiniCardProps) {
  const [monthOffsetFromLatest, setMonthOffsetFromLatest] = useState(0);

  const { months, scoreMap, rangeStart, rangeEnd } = useMemo(() => {
    const map = buildDailyScoreMap(data);
    const end = new Date();
    end.setHours(0, 0, 0, 0);

    const safeDays = days <= 0 ? 365 : days;
    const start = new Date(end);
    start.setDate(end.getDate() - (safeDays - 1));

    const monthList: MonthOption[] = [];
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    while (cursor <= end) {
      const monthStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
      const monthEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
      monthList.push({
        year: cursor.getFullYear(),
        month: cursor.getMonth(),
        label: `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`,
        startDate: monthStart < start ? new Date(start) : monthStart,
        endDate: monthEnd > end ? new Date(end) : monthEnd,
      });
      cursor.setMonth(cursor.getMonth() + 1);
      cursor.setDate(1);
    }

    return { months: monthList, scoreMap: map, rangeStart: start, rangeEnd: end };
  }, [data, days]);

  const latestMonthIndex = months.length - 1;
  const selectedMonthIndex = latestMonthIndex < 0
    ? -1
    : Math.max(0, latestMonthIndex - monthOffsetFromLatest);
  const selectedMonth = selectedMonthIndex >= 0 ? months[selectedMonthIndex] : null;

  const { cells, activeDays } = useMemo(() => {
    if (!selectedMonth) {
      return {
        cells: [] as Array<{ key: string; color: string; inMonth: boolean; isToday: boolean; score: number | null }>,
        activeDays: 0,
      };
    }

    const first = new Date(selectedMonth.year, selectedMonth.month, 1);
    const gridStart = new Date(first);
    const mondayOffset = (first.getDay() + 6) % 7;
    gridStart.setDate(first.getDate() - mondayOffset);

    const todayKey = formatDateKey(new Date());

    const list: Array<{ key: string; color: string; inMonth: boolean; isToday: boolean; score: number | null }> = [];
    let count = 0;

    for (let i = 0; i < 42; i += 1) {
      const day = new Date(gridStart);
      day.setDate(gridStart.getDate() + i);
      const key = formatDateKey(day);
      const inRange = day >= rangeStart && day <= rangeEnd;
      const inMonth = day.getMonth() === selectedMonth.month;
      const score = inRange ? scoreMap.get(key) ?? null : null;
      if (inMonth && score !== null) count += 1;
      const level = getHeatmapLevelByScore(score);
      // 仅在“当前选中月 + 有效数据范围”内展示今天焦点，避免相邻月份占位格误高亮。
      list.push({ key, color: level.color, inMonth, isToday: inRange && inMonth && key === todayKey, score });
    }

    return { cells: list, activeDays: count };
  }, [selectedMonth, rangeStart, rangeEnd, scoreMap]);

  return (
    <GlassCard
      className={cn('overflow-hidden group', className)}
      hover={false}
    >
      <CardContent className="p-5">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div
            className={cn(
              'inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-primary/15 text-[color:var(--text-brand)] group-hover:bg-primary/25',
              MOTION_FOUNDATION.css.hover.cardSubtle.className,
              MOTION_FOUNDATION.css.hover.cardSubtle.groupActive,
            )}
          >
            <CalendarDays className="h-5 w-5" strokeWidth={2} />
          </div>
          <div className="text-right">
            <p className="text-token-meta font-medium uppercase tracking-wider text-muted-foreground">情绪热力图</p>
            <p className="mt-1 text-token-meta text-muted-foreground">月历切换</p>
          </div>
        </div>

        <div className="mb-3 flex items-center justify-between rounded-[var(--radius-md)] border border-transparent bg-background/45 px-2 py-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 w-6 rounded-[var(--radius-sm)] p-0"
            disabled={selectedMonthIndex <= 0}
            onClick={() => setMonthOffsetFromLatest((v) => Math.min(latestMonthIndex, v + 1))}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <div className="text-center">
            <div className="text-token-meta font-semibold text-foreground">{selectedMonth?.label ?? '-'}</div>
            <div className="text-token-meta text-muted-foreground">
              {selectedMonth ? (
                <>
                  <AnimatedNumber value={activeDays} /> 天有记录
                </>
              ) : (
                '-'
              )}
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 w-6 rounded-[var(--radius-sm)] p-0"
            disabled={selectedMonthIndex >= latestMonthIndex}
            onClick={() => setMonthOffsetFromLatest((v) => Math.max(0, v - 1))}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="mb-1 grid grid-cols-7 justify-items-center gap-1">
          {WEEKDAY_LABELS.map((label) => (
            <div key={label} className="w-4 text-center text-token-meta leading-none text-muted-foreground">
              {label}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 justify-items-center gap-1">
          {cells.map((cell) => (
            <Button
              key={cell.key}
              type="button"
              variant="ghost"
              size="iconXs"
              disabled={!cell.inMonth}
              aria-label={`${cell.key} ${cell.score === null ? '无数据' : `${cell.score}分`}`}
              className={cn(
                'h-4 w-4 min-h-0 min-w-0 rounded-[calc(var(--radius-sm)/2)] border border-border/50 p-0 transition-colors',
                MOTION_FOUNDATION.css.hover.heatmapCell.className,
                cell.inMonth ? 'cursor-pointer' : 'opacity-30 cursor-default',
                cell.inMonth && cell.score !== null && MOTION_FOUNDATION.css.hover.heatmapCell.hover,
                cell.inMonth && cell.score === null && MOTION_FOUNDATION.css.hover.heatmapCell.emptyHover,
                cell.inMonth && MOTION_FOUNDATION.css.hover.heatmapCell.active,
                cell.isToday && 'border-primary/80 ring-1 ring-primary/40',
                MOTION_FOUNDATION.css.hover.heatmapCell.focus,
              )}
              style={{
                backgroundColor: cell.color,
              }}
              tooltip={`${cell.key} ${cell.score === null ? '无数据' : `${cell.score} 分`}`}
            />
          ))}
        </div>

        {/*
          色阶说明。此前这张卡**完全没有图例** —— 一片浅色格子对用户毫无意义，
          同时卡片底部还留着约 45px 空白。补上图例一举两得：
          既解释了颜色含义，又让卡片内容触底（`mt-auto` 把它钉在底部）。
        */}
        <div className="mt-auto pt-4">
          <HeatmapLegend compact />
        </div>
      </CardContent>
    </GlassCard>
  );
}

/**
 * 趋势折线图组件
 * 展示统一健康指数（0-100，越高越好）趋势
 */
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useMemo } from 'react';
import type { TrendDataPoint, UnifiedTrendDataPoint } from '@/types/analytics';
import { CHART_CONFIG, formatChartDate } from '@/lib/analytics-config';
import { FRAMER_MOTION } from '@/lib/motion-config';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { BaseChart } from './BaseChart';
import { TooltipBox, TooltipTitle, TooltipDataRow } from '@/components/common/TooltipBox';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { ArrowDownRight, ArrowUpRight, Minus, TrendingUp } from 'lucide-react';

interface AggregatedUnifiedPoint {
  date: string;
  score: number;
}

type TrendDirection = 'improving' | 'worsening' | 'stable' | 'insufficient';

function calculateSlope(points: AggregatedUnifiedPoint[]): number {
  if (points.length < 2) {
    return 0;
  }

  const n = points.length;
  const sumX = points.reduce((total, _, index) => total + index, 0);
  const sumY = points.reduce((total, point) => total + point.score, 0);
  const sumXY = points.reduce((total, point, index) => total + index * point.score, 0);
  const sumXX = points.reduce((total, _, index) => total + index * index, 0);
  const denominator = n * sumXX - sumX * sumX;

  if (denominator === 0) {
    return 0;
  }

  return (n * sumXY - sumX * sumY) / denominator;
}

interface TrendLineChartProps {
  data: TrendDataPoint[];
  unifiedData?: UnifiedTrendDataPoint[];
  isLoading?: boolean;
  className?: string;
}

interface ChartDataPoint {
  date: string;
  formattedDate: string;
  healthIndex: number;
  rawCount: number;
  templateCount: number;
}

interface TooltipPayloadEntry {
  value: number;
  payload: ChartDataPoint;
}

interface UnifiedTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  detailByDateMap: Map<string, Array<{ label: string; value: number }>>;
}

function UnifiedTooltip({ active, payload, detailByDateMap }: UnifiedTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const first = payload[0];
  const date = first?.payload?.date;
  if (!date) return null;

  const detailRows = detailByDateMap.get(date) ?? [];

  return (
    <TooltipBox className="min-w-[calc(var(--space-10)*3+var(--space-5))]">
      <TooltipTitle title={date} />
      <div className="space-y-1.5">
        <TooltipDataRow label="统一健康指数" value={Number(first.value).toFixed(1)} color="hsl(var(--primary))" />
        <TooltipDataRow label="当日记录数" value={first.payload.rawCount} />
        <TooltipDataRow label="当日量表数" value={first.payload.templateCount} />
        {detailRows.map((entry) => (
          <TooltipDataRow key={`${date}-${entry.label}`} label={entry.label} value={entry.value} />
        ))}
      </div>
    </TooltipBox>
  );
}

export function TrendLineChart({ data, unifiedData = [], isLoading = false, className }: TrendLineChartProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const chartData = useMemo<ChartDataPoint[]>(
    () =>
      unifiedData
        .filter((item) => Number.isFinite(item.score))
        .map((item) => ({
          date: item.date.length >= 10 ? item.date.slice(0, 10) : item.date,
          formattedDate: formatChartDate(item.date),
          healthIndex: item.score,
          rawCount: item.raw_count,
          templateCount: item.template_count,
        }))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [unifiedData]
  );

  const detailByDateMap = useMemo(() => {
    const map = new Map<string, Array<{ label: string; value: number }>>();
    for (const item of data) {
      if (!Number.isFinite(item.score)) continue;
      const dateKey = item.date.length >= 10 ? item.date.slice(0, 10) : item.date;
      const existing = map.get(dateKey) ?? [];
      existing.push({ label: item.template_name, value: item.score });
      map.set(dateKey, existing);
    }

    for (const [date, items] of map) {
      const grouped = new Map<string, { sum: number; count: number }>();
      for (const entry of items) {
        const acc = grouped.get(entry.label) ?? { sum: 0, count: 0 };
        acc.sum += entry.value;
        acc.count += 1;
        grouped.set(entry.label, acc);
      }
      const merged = Array.from(grouped.entries()).map(([label, acc]) => ({
        label,
        value: Math.round(acc.sum / acc.count),
      }));
      map.set(date, merged);
    }
    return map;
  }, [data]);

  const latest = chartData.length > 0 ? chartData[chartData.length - 1] : null;

  const trendSummary = useMemo(() => {
    if (!latest) {
      return null;
    }

    const windowPoints: AggregatedUnifiedPoint[] = chartData.slice(-5).map((item) => ({
      date: item.date,
      score: item.healthIndex,
    }));

    if (windowPoints.length < 3) {
      return {
        direction: 'insufficient' as TrendDirection,
        sampleCount: windowPoints.length,
        text: '统一健康指数样本不足 3 天，暂不判断趋势。',
        toneClassName: 'text-muted-foreground',
        icon: Minus,
      };
    }

    const firstPoint = windowPoints[0];
    const lastPoint = windowPoints[windowPoints.length - 1];
    const delta = lastPoint.score - firstPoint.score;
    const slope = calculateSlope(windowPoints);
    const isStable = Math.abs(delta) < 1 || Math.abs(slope) < 0.35;

    if (isStable) {
      return {
        direction: 'stable' as TrendDirection,
        sampleCount: windowPoints.length,
        text: `统一健康指数（近 ${windowPoints.length} 天）基本持平。`,
        toneClassName: 'text-muted-foreground',
        icon: Minus,
      };
    }

    const scoreMovedUp = delta > 0;
    const isImproving = scoreMovedUp;

    return {
      direction: (isImproving ? 'improving' : 'worsening') as TrendDirection,
      sampleCount: windowPoints.length,
      text: `统一健康指数（近 ${windowPoints.length} 天）${scoreMovedUp ? '上升' : '下降'} ${Math.abs(delta).toFixed(1)} 分，呈${isImproving ? '改善' : '走弱'}趋势。`,
      toneClassName: isImproving ? 'text-[color:var(--severity-low-ink)]' : 'text-[color:var(--severity-high-ink)]',
      icon: scoreMovedUp ? ArrowUpRight : ArrowDownRight,
    };
  }, [chartData, latest]);

  const uniqueTemplates = useMemo(() => new Set(data.map((item) => item.template_name)).size, [data]);

  return (
    <BaseChart
      title="情绪健康指数趋势"
      description="按天聚合所有量表，标准化后形成 0-100 统一健康指数"
      isLoading={isLoading}
      isEmpty={chartData.length === 0}
      emptyText="还没有测评记录"
      className={className}
    >
      <div className="mb-5 rounded-[var(--radius-xl)] border border-transparent bg-muted/25 px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-token-body-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <TrendingUp className="h-4 w-4 text-[color:var(--text-brand)]" />
            <span>筛选范围样本数 <AnimatedNumber value={data.length} /></span>
          </div>
          <div className="text-muted-foreground">量表数 <AnimatedNumber value={uniqueTemplates} /></div>
          {latest && (
            <div className="text-muted-foreground">
              最近一天健康指数: <span className="font-medium text-foreground"><AnimatedNumber value={latest.healthIndex} decimals={1} /></span>
            </div>
          )}
          {trendSummary && (
            <div className={`flex items-center gap-2 ${trendSummary.toneClassName}`}>
              <trendSummary.icon className="h-4 w-4" />
              <span>{trendSummary.text}</span>
            </div>
          )}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={CHART_CONFIG.container.minHeight}>
        <LineChart data={chartData} margin={{ top: 8, right: 20, left: 6, bottom: 6 }}>
          <CartesianGrid stroke="hsl(var(--border) / 0.55)" vertical={false} />
          <XAxis
            dataKey="formattedDate"
            {...CHART_CONFIG.axis}
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[0, 100]}
            {...CHART_CONFIG.axis}
            tickLine={false}
            axisLine={false}
            width={40}
          />
          <Tooltip content={<UnifiedTooltip detailByDateMap={detailByDateMap} />} {...CHART_CONFIG.tooltip.defaultProps} />

          <Line
            key="unified-health-index-line"
            type="monotone"
            dataKey="healthIndex"
            name="统一健康指数"
            stroke={CHART_CONFIG.colors.primary}
            strokeWidth={2.6}
            dot={{ r: 2.8, strokeWidth: 0, fill: CHART_CONFIG.colors.primary }}
            activeDot={{ r: 4.8, strokeWidth: 0, fill: CHART_CONFIG.colors.primary }}
            connectNulls
            // 折线入场/刷新过渡：原本这里是 `isAnimationActive={false}`（整条线直接跳到终点）。
            // 打开后，recharts 会在 data 变化时把折线从旧值补间到新值 —— 配合
            // BaseChart 的 StateSwap 淡入，就是「卡片淡入 + 折线自己长出来」。
            // reduced motion 下关掉，回到瞬时切换。
            // duration 从 token 链推导（slowSeconds × msPerSecond = 380ms），不写字面量。
            isAnimationActive={!prefersReducedMotion}
            animationDuration={FRAMER_MOTION.time.slowSeconds * FRAMER_MOTION.time.msPerSecond}
          />
        </LineChart>
      </ResponsiveContainer>
    </BaseChart>
  );
}


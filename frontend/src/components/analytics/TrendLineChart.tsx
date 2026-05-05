/**
 * 趋势折线图组件
 * 以统一、克制的视觉风格展示分数变化趋势
 */
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { useMemo } from 'react';
import type { TrendDataPoint } from '@/services/api';
import { CHART_CONFIG, ASSESSMENT_CATEGORIES, formatChartDate } from '@/lib/analytics-config';
import { BaseChart } from './BaseChart';
import { TooltipBox, TooltipTitle, TooltipDataRow } from '@/components/common/TooltipBox';
import { ArrowDownRight, ArrowUpRight, Minus, TrendingUp } from 'lucide-react';

interface AggregatedTemplatePoint {
  date: string;
  score: number;
}

type TrendDirection = 'improving' | 'worsening' | 'stable' | 'insufficient';

function calculateSlope(points: AggregatedTemplatePoint[]): number {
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
  isLoading?: boolean;
  className?: string;
}

interface ChartDataPoint {
  date: string;
  formattedDate: string;
  [key: string]: string | number | undefined;
}

interface TooltipPayloadEntry {
  dataKey: string;
  name: string;
  value: number;
  color: string;
  payload: ChartDataPoint;
}

// 自定义 Tooltip - 使用统一的TooltipBox组件
function CustomTooltip({ active, payload }: { active?: boolean; payload?: TooltipPayloadEntry[] }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const dedupedPayload = payload.filter((entry, index, arr) => {
    if (!Number.isFinite(entry.value)) return false;
    return arr.findIndex((item) => item.dataKey === entry.dataKey) === index;
  });

  if (dedupedPayload.length === 0) return null;

  return (
    <TooltipBox className="min-w-[calc(var(--space-10)*3+var(--space-5))]">
      <TooltipTitle title={dedupedPayload[0].payload.date} />
      <div className="space-y-1.5">
        {dedupedPayload.map((entry) => (
          <TooltipDataRow
            key={entry.dataKey}
            label={entry.name}
            value={entry.value}
            color={entry.color}
          />
        ))}
      </div>
    </TooltipBox>
  );
}

export function TrendLineChart({ data, isLoading = false, className }: TrendLineChartProps) {
  const normalizedData = useMemo(
    () =>
      data
        .filter((item) => Number.isFinite(item.score))
        .map((item) => ({
          ...item,
          date: item.date.length >= 10 ? item.date.slice(0, 10) : item.date,
        }))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [data]
  );

  const templateNames = useMemo(
    () => Array.from(new Set(normalizedData.map((d) => d.template_name))),
    [normalizedData]
  );

  // 转换数据格式以支持多条线（O(n)），避免 reduce + find 的 O(n^2)
  const chartData = useMemo(() => {
    const groupedByDate = new Map<string, ChartDataPoint>();
    const scoreAccumulator = new Map<string, { sum: number; count: number }>();

    for (const item of normalizedData) {
      const existing = groupedByDate.get(item.date) ?? {
        date: item.date,
        formattedDate: formatChartDate(item.date),
      };

      const aggKey = `${item.date}__${item.template_name}`;
      const agg = scoreAccumulator.get(aggKey) ?? { sum: 0, count: 0 };
      agg.sum += item.score;
      agg.count += 1;
      scoreAccumulator.set(aggKey, agg);

      existing[item.template_name] = Math.round(agg.sum / agg.count);
      groupedByDate.set(item.date, existing);
    }

    return Array.from(groupedByDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [normalizedData]);

  const latest = normalizedData.length > 0 ? normalizedData[normalizedData.length - 1] : null;
  const uniqueTemplates = templateNames.length;

  const templateSeriesMap = useMemo(() => {
    const map = new Map<string, AggregatedTemplatePoint[]>();

    for (const point of chartData) {
      for (const templateName of templateNames) {
        const value = point[templateName];
        if (typeof value !== 'number' || !Number.isFinite(value)) {
          continue;
        }

        const existing = map.get(templateName) ?? [];
        existing.push({ date: point.date, score: value });
        map.set(templateName, existing);
      }
    }

    return map;
  }, [chartData, templateNames]);

  const latestTemplateSeries = latest ? (templateSeriesMap.get(latest.template_name) ?? []) : [];

  const trendSummary = useMemo(() => {
    if (!latest) {
      return null;
    }

    const windowPoints = latestTemplateSeries.slice(-5);
    if (windowPoints.length < 3) {
      return {
        direction: 'insufficient' as TrendDirection,
        sampleCount: windowPoints.length,
        templateName: latest.template_name,
        text: '最近一次同量表对比：样本不足 3 次，暂不判断趋势。',
        toneClassName: 'text-muted-foreground',
        icon: Minus,
      };
    }

    const firstPoint = windowPoints[0];
    const lastPoint = windowPoints[windowPoints.length - 1];
    const delta = lastPoint.score - firstPoint.score;
    const slope = calculateSlope(windowPoints);
    const categoryKey = latest.category;
    const maxScore = categoryKey && categoryKey in ASSESSMENT_CATEGORIES
      ? ASSESSMENT_CATEGORIES[categoryKey as keyof typeof ASSESSMENT_CATEGORIES].maxScore
      : 100;
    const scoreDirection = categoryKey && categoryKey in ASSESSMENT_CATEGORIES
      ? ASSESSMENT_CATEGORIES[categoryKey as keyof typeof ASSESSMENT_CATEGORIES].scoreDirection
      : 'higher_worse';
    const isStable = Math.abs(delta) < 1 || Math.abs(slope) < Math.max(maxScore * 0.015, 0.35);

    if (isStable) {
      return {
        direction: 'stable' as TrendDirection,
        sampleCount: windowPoints.length,
        templateName: latest.template_name,
        text: `最近一次同量表对比（近 ${windowPoints.length} 次）：分数基本持平。`,
        toneClassName: 'text-muted-foreground',
        icon: Minus,
      };
    }

    const scoreMovedUp = delta > 0;
    const isImproving = scoreDirection === 'higher_better' ? scoreMovedUp : !scoreMovedUp;

    return {
      direction: (isImproving ? 'improving' : 'worsening') as TrendDirection,
      sampleCount: windowPoints.length,
      templateName: latest.template_name,
      text: `最近一次同量表对比（近 ${windowPoints.length} 次）：分数${scoreMovedUp ? '上升' : '下降'} ${Math.abs(delta)} 分，呈${isImproving ? '改善' : '走弱'}趋势。`,
      toneClassName: isImproving ? 'text-[color:var(--severity-low)]' : 'text-[color:var(--severity-high)]',
      icon: scoreMovedUp ? ArrowUpRight : ArrowDownRight,
    };
  }, [latest, latestTemplateSeries]);

  const categoryColorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of normalizedData) {
      if (map.has(item.template_name)) continue;
      const category = item.category;
      const color = category && category in ASSESSMENT_CATEGORIES
        ? ASSESSMENT_CATEGORIES[category as keyof typeof ASSESSMENT_CATEGORIES].color
        : CHART_CONFIG.colors.primary;
      map.set(item.template_name, color);
    }
    return map;
  }, [normalizedData]);

  return (
    <BaseChart
      title="分数趋势"
      description="关注分数变化节奏，优先观察长期走向"
      isLoading={isLoading}
      isEmpty={data.length === 0}
      emptyText="还没有测评记录"
      className={className}
    >
      <div className="mb-5 rounded-[var(--radius-xl)] border border-transparent bg-muted/25 px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-token-body-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <TrendingUp className="h-4 w-4 text-primary" />
            <span>筛选范围样本数 {data.length}</span>
          </div>
          <div className="text-muted-foreground">量表数 {uniqueTemplates}</div>
          {latest && (
            <div className="text-muted-foreground">
              最近一次 {latest.template_name}: <span className="font-medium text-foreground">{latest.score} 分</span>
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
            {...CHART_CONFIG.axis}
            tickLine={false}
            axisLine={false}
            width={36}
          />
          <Tooltip
            content={<CustomTooltip />}
            {...CHART_CONFIG.tooltip.defaultProps}
          />
          <Legend
            verticalAlign="top"
            align="left"
            iconType="circle"
            wrapperStyle={{ paddingBottom: 'var(--space-2)' }}
          />

          {templateNames.map((name) => {
            const color = categoryColorMap.get(name) ?? CHART_CONFIG.colors.primary;

            return (
              <Line
                key={`${name}-line`}
                type="monotone"
                dataKey={name}
                name={name}
                stroke={color}
                strokeWidth={2}
                dot={{ r: 2.5, strokeWidth: 0, fill: color }}
                activeDot={{ r: 4.5, strokeWidth: 0, fill: color }}
                connectNulls
                isAnimationActive={false}
              />
            );
          })}
        </LineChart>
      </ResponsiveContainer>
    </BaseChart>
  );
}

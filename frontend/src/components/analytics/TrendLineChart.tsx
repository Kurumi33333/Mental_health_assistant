/**
 * 趋势折线图组件
 * 以统一、克制的视觉风格展示分数变化趋势
 */
import {
  Area,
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
import { TrendingUp } from 'lucide-react';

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
    <TooltipBox className="min-w-[150px]">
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
  const previousSameTemplate = latest
    ? [...normalizedData]
        .reverse()
        .find((item) => item.template_name === latest.template_name && item.date < latest.date)
    : null;
  const delta = latest && previousSameTemplate ? latest.score - previousSameTemplate.score : null;

  const uniqueTemplates = templateNames.length;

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
      <div className="mb-5 rounded-2xl border border-border/60 bg-muted/25 px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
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
          {delta !== null && (
            <div className={delta <= 0 ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}>
              较该量表上次 {delta <= 0 ? '下降' : '上升'} {Math.abs(delta)} 分
            </div>
          )}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={CHART_CONFIG.container.minHeight}>
        <LineChart data={chartData} margin={{ top: 8, right: 20, left: 6, bottom: 6 }}>
          <CartesianGrid stroke="hsl(215 15% 88% / 0.45)" vertical={false} />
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
            wrapperStyle={{ paddingBottom: '10px' }}
          />

          {templateNames.map((name) => {
            const color = categoryColorMap.get(name) ?? CHART_CONFIG.colors.primary;

            return [
              <Area
                key={`${name}-area`}
                type="monotone"
                dataKey={name}
                name={name}
                fill={color}
                fillOpacity={0.08}
                stroke="none"
                legendType="none"
                isAnimationActive={false}
              />,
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
              />,
            ];
          })}
        </LineChart>
      </ResponsiveContainer>
    </BaseChart>
  );
}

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
  level?: string;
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

  return (
    <TooltipBox className="min-w-[150px]">
      <TooltipTitle title={payload[0].payload.date} />
      <div className="space-y-1.5">
        {payload.map((entry) => (
          <TooltipDataRow
            key={entry.dataKey}
            label={entry.name}
            value={entry.value}
            color={entry.color}
          />
        ))}
      </div>
      {payload[0].payload.level && (
        <div className="mt-2 border-t border-border/70 pt-2">
          <TooltipDataRow label="等级" value={payload[0].payload.level} />
        </div>
      )}
    </TooltipBox>
  );
}

export function TrendLineChart({ data, isLoading = false, className }: TrendLineChartProps) {
  // 转换数据格式以支持多条线
  const chartData = data.reduce((acc, item) => {
    const dateKey = item.date;
    const existing = acc.find(d => d.date === dateKey);

    if (existing) {
      existing[item.template_name] = item.score;
    } else {
      acc.push({
        date: dateKey,
        formattedDate: formatChartDate(dateKey),
        [item.template_name]: item.score,
        level: item.level ?? undefined,
      });
    }

    return acc;
  }, [] as ChartDataPoint[]);

  // 获取所有模板名称
  const templateNames = Array.from(new Set(data.map(d => d.template_name)));

  const latest = data[data.length - 1];
  const previous = data.length > 1 ? data[data.length - 2] : null;
  const delta = latest && previous ? latest.score - previous.score : null;

  const uniqueTemplates = new Set(data.map((item) => item.template_name)).size;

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
              较上次 {delta <= 0 ? '下降' : '上升'} {Math.abs(delta)} 分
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
            const category = data.find(d => d.template_name === name)?.category;
            const color = category && category in ASSESSMENT_CATEGORIES
              ? ASSESSMENT_CATEGORIES[category as keyof typeof ASSESSMENT_CATEGORIES].color
              : CHART_CONFIG.colors.primary;

            return [
              <Area
                key={`${name}-area`}
                type="monotone"
                dataKey={name}
                fill={color}
                fillOpacity={0.08}
                stroke="none"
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
              />,
            ];
          })}
        </LineChart>
      </ResponsiveContainer>
    </BaseChart>
  );
}

/**
 * 趋势折线图组件
 * 显示分数随时间的变化趋势
 * 
 * 设计优化：
 * - 使用统一的TooltipBox组件
 * - 折线颜色使用低饱和度配色
 * - 数据点清晰但不过度强调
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
import type { TrendDataPoint } from '@/services/api';
import { CHART_CONFIG, ASSESSMENT_CATEGORIES, formatDate } from '@/lib/analytics-config';
import { BaseChart } from './BaseChart';
import { TooltipBox, TooltipDataRow } from '@/components/common/TooltipBox';

interface TrendLineChartProps {
  data: TrendDataPoint[];
  isLoading?: boolean;
  className?: string;
}

// 自定义 Tooltip - 使用统一的TooltipBox组件
function CustomTooltip({ active, payload }: any) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <TooltipBox className="min-w-[150px]">
      <p className="text-sm font-medium text-foreground mb-2.5 pb-2 border-b border-black/[0.08] dark:border-white/[0.12]">
        {payload[0].payload.date}
      </p>
      <div className="space-y-1.5">
        {payload.map((entry: any) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <div
                className="w-2 h-2 rounded-full ring-1 ring-white/20 flex-shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-muted-foreground">{entry.name}</span>
            </div>
            <span className="font-semibold text-foreground font-mono">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
      {payload[0].payload.level && (
        <div className="mt-2 pt-2 border-t border-black/[0.08] dark:border-white/[0.12]">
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
        formattedDate: formatDate(dateKey),
        [item.template_name]: item.score,
        level: item.level
      });
    }

    return acc;
  }, [] as any[]);

  // 获取所有模板名称
  const templateNames = Array.from(new Set(data.map(d => d.template_name)));

  return (
    <BaseChart
      title="分数趋势"
      description="查看测评分数随时间的变化"
      isLoading={isLoading}
      isEmpty={data.length === 0}
      emptyText="还没有测评记录"
      className={className}
    >
      <ResponsiveContainer width="100%" height={CHART_CONFIG.container.minHeight}>
        <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid {...CHART_CONFIG.grid} />
          <XAxis
            dataKey="formattedDate"
            {...CHART_CONFIG.axis}
            tick={{ fontSize: 12 }}
          />
          <YAxis
            {...CHART_CONFIG.axis}
            label={{ value: '分数', angle: -90, position: 'insideLeft', style: CHART_CONFIG.axis.style }}
          />
          <Tooltip 
            content={<CustomTooltip />} 
            {...CHART_CONFIG.tooltip.defaultProps}
          />
          <Legend {...CHART_CONFIG.legend} />

          {templateNames.map((name) => {
            const category = data.find(d => d.template_name === name)?.category;
            const color = category && category in ASSESSMENT_CATEGORIES
              ? ASSESSMENT_CATEGORIES[category as keyof typeof ASSESSMENT_CATEGORIES].color
              : CHART_CONFIG.colors.primary;

            return (
              <Line
                key={name}
                type="monotone"
                dataKey={name}
                name={name}
                stroke={color}
                strokeWidth={CHART_CONFIG.lineChart.strokeWidth}
                dot={CHART_CONFIG.lineChart.dot}
                activeDot={CHART_CONFIG.lineChart.activeDot}
              />
            );
          })}
        </LineChart>
      </ResponsiveContainer>
    </BaseChart>
  );
}

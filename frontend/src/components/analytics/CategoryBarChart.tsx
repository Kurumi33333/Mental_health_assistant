/**
 * 类别对比柱状图组件
 * 显示不同量表类别的平均分对比
 * 
 * 设计优化：
 * - 使用统一的TooltipBox和TooltipDataRow组件
 * - 柱状图圆角12px（符合MD级）
 * - 柱状图颜色使用低饱和度配色
 */
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell
} from 'recharts';
import type { CategoryComparison } from '@/services/api';
import { CHART_CONFIG, ASSESSMENT_CATEGORIES } from '@/lib/analytics-config';
import type { AssessmentCategory } from '@/lib/analytics-config';
import { BaseChart } from './BaseChart';
import { TooltipBox, TooltipTitle, TooltipDataRow } from '@/components/common/TooltipBox';

interface CategoryBarChartProps {
  data: CategoryComparison[];
  isLoading?: boolean;
  className?: string;
}

interface CategoryTooltipPayload {
  template_name: string;
  average_score: number;
  count: number;
  latest_score: number | null;
}

interface CategoryTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: CategoryTooltipPayload }>;
}

// 自定义 Tooltip - 使用统一的TooltipBox组件
function CustomTooltip({ active, payload }: CategoryTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const data = payload[0].payload;
  return (
    <TooltipBox className="min-w-[180px]">
      <TooltipTitle title={data.template_name} />
      <div className="space-y-2">
        <TooltipDataRow 
          label="平均分" 
          value={`${data.average_score} 分`} 
          highlight 
        />
        <TooltipDataRow 
          label="测评次数" 
          value={`${data.count} 次`} 
        />
        {data.latest_score !== null && (
          <div className="pt-2 border-t border-black/[0.08] dark:border-white/[0.12]">
            <TooltipDataRow 
              label="最近得分" 
              value={`${data.latest_score} 分`} 
            />
          </div>
        )}
      </div>
    </TooltipBox>
  );
}

export function CategoryBarChart({ data, isLoading = false, className }: CategoryBarChartProps) {
  // 为每个类别分配颜色
  const chartData = data.map(item => ({
    ...item,
    color: item.category in ASSESSMENT_CATEGORIES
      ? ASSESSMENT_CATEGORIES[item.category as AssessmentCategory].color
      : CHART_CONFIG.colors.primary,
    displayName: ASSESSMENT_CATEGORIES[item.category as AssessmentCategory]?.label || item.template_name
  }));

  return (
    <BaseChart
      title="量表对比"
      description="不同量表的平均分对比"
      isLoading={isLoading}
      isEmpty={data.length === 0}
      emptyText="暂无对比数据"
      className={className}
    >
      <ResponsiveContainer width="100%" height={CHART_CONFIG.container.minHeight}>
        <BarChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid {...CHART_CONFIG.grid} />
          <XAxis
            dataKey="displayName"
            {...CHART_CONFIG.axis}
            tick={{ fontSize: 12 }}
          />
          <YAxis
            {...CHART_CONFIG.axis}
            label={{ value: '平均分', angle: -90, position: 'insideLeft', style: CHART_CONFIG.axis.style }}
          />
          <Tooltip 
            content={<CustomTooltip />} 
            {...CHART_CONFIG.tooltip.defaultProps}
          />
          <Legend
            {...CHART_CONFIG.legend}
            formatter={() => '平均分'}
          />
          <Bar
            dataKey="average_score"
            name="平均分"
            radius={CHART_CONFIG.barChart.radius}
            maxBarSize={CHART_CONFIG.barChart.barSize}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </BaseChart>
  );
}

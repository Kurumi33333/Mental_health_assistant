/**
 * 等级分布饼图组件
 * 显示各等级测评次数的占比
 * 
 * 设计优化：
 * - 使用低饱和度柔和配色（来自设计系统）
 * - 标签仅显示占比＞0的项，避免重叠和视觉噪音
 * - Tooltip使用统一的TooltipBox组件
 */
import {
  PieChart,
  Pie,
  Cell,
  Legend,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import type { PieLabelRenderProps } from 'recharts';
import type { LevelDistribution } from '@/services/api';
import { CHART_CONFIG, RESULT_LEVELS } from '@/lib/analytics-config';
import type { ResultLevel } from '@/lib/analytics-config';
import { BaseChart } from './BaseChart';
import { TooltipBox, TooltipTitle, TooltipDataRow } from '@/components/common/TooltipBox';

interface LevelPieChartProps {
  data: LevelDistribution[];
  isLoading?: boolean;
  className?: string;
}

interface TooltipPayloadEntry {
  payload: {
    level: string;
    count: number;
    percentage: number;
    color: string;
  };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
}

// 自定义 Tooltip - 使用统一的TooltipBox组件
function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const data = payload[0].payload;
  const levelLabel = RESULT_LEVELS[data.level as ResultLevel]?.label || data.level;

  return (
    <TooltipBox className="min-w-[160px]">
      <TooltipTitle color={data.color} title={levelLabel} />
      <div className="space-y-2">
        <TooltipDataRow label="次数" value={`${data.count} 次`} />
        <TooltipDataRow label="占比" value={`${data.percentage}%`} highlight />
      </div>
    </TooltipBox>
  );
}

type LabelProps = PieLabelRenderProps & {
  level?: string;
  percentage?: number;
};

// 自定义标签
function renderLabel(props: LabelProps) {
  const { cx = 0, cy = 0, midAngle = 0, outerRadius = 0, level, percentage } = props;
  const RADIAN = Math.PI / 180;
  // 将标签放置在比外圆稍远一点的地方
  const radius = outerRadius + 20;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  const label = RESULT_LEVELS[level as ResultLevel]?.label || level;
  
  // 只有占比大于 0 才显示标签，避免重叠
  if (percentage === 0) return null;

  return (
    <text
      x={x}
      y={y}
      fill="currentColor"
      className="text-[11px] fill-muted-foreground font-medium"
      textAnchor={x > cx ? 'start' : 'end'}
      dominantBaseline="central"
    >
      {`${label} ${percentage}%`}
    </text>
  );
}

export function LevelPieChart({ data, isLoading = false, className }: LevelPieChartProps) {
  // 为每个等级分配颜色
  const chartData = data.map(item => ({
    ...item,
    color: RESULT_LEVELS[item.level as ResultLevel]?.color || CHART_CONFIG.colors.neutral
  }));

  return (
    <BaseChart
      title="等级分布"
      description="各等级测评次数占比"
      isLoading={isLoading}
      isEmpty={data.length === 0}
      emptyText="暂无等级数据"
      className={className}
    >
      <ResponsiveContainer width="100%" height={CHART_CONFIG.container.minHeight}>
        <PieChart margin={{ top: 10, right: 45, left: 45, bottom: 10 }}>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={true}
            label={renderLabel}
            outerRadius={80}
            innerRadius={CHART_CONFIG.pieChart.innerRadius}
            paddingAngle={CHART_CONFIG.pieChart.paddingAngle}
            minAngle={5}
            dataKey="count"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip 
            content={<CustomTooltip />} 
            {...CHART_CONFIG.tooltip.defaultProps}
          />
          <Legend
            {...CHART_CONFIG.legend}
            formatter={(_value, entry) => {
              const level = (entry as unknown as { payload: { level: string } }).payload?.level as ResultLevel;
              return RESULT_LEVELS[level]?.label || level;
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </BaseChart>
  );
}

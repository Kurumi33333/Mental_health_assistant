/**
 * 统计磁贴区（数据分析页）
 *
 * ## 为什么重写成 bento
 * 旧实现是「3 张统计卡 + 1 张热力图」等宽四列网格。三张统计卡内部
 * `h-full`，会被**最高的那张热力图**（约 260px）拉伸 —— 而它们的内容
 * 只有一个图标、一行标题、一个位数很少的数字，于是每张卡下方留下
 * 约 120px 的纯空白。「大空卡」的根因不是 padding，是**等高拉伸**。
 *
 * 现在：
 * - 左 2/3：3 个**内容自适应高度**的紧凑指标磁贴（不再被拉伸），
 *   下方接一张「等级分布」卡用 `flex-1` 吸收剩余高度。
 * - 右 1/3：情绪热力图，保持原有高度作为整块的行高基准。
 *
 * 「等级分布」不是为填而填 —— 后端一直在下发 `level_distribution`，
 * 前端此前从未渲染过。它既补上了信息缺口，又正好是那块空白的最佳填充物。
 */
import { ClipboardList, TrendingUp, Calendar, type LucideIcon } from 'lucide-react';
import { GlassCard } from '@/components/common';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import type { LevelDistribution, StatisticsOverview, TrendDataPoint } from '@/types/analytics';
import { EmotionHeatmapMiniCard } from './EmotionHeatmapMiniCard';
import { LevelDistributionBar } from './LevelDistributionBar';

interface StatsCardsProps {
  data: StatisticsOverview;
  trendData: TrendDataPoint[];
  selectedDays: number;
  levelDistribution: LevelDistribution[];
}

interface MetricTileConfig {
  title: string;
  value: number;
  unit: string;
  /** 一行说明。旧版卡片本来有，重写时若省掉，磁贴会显得单薄、也少了信息量。 */
  caption: string;
  icon: LucideIcon;
}

/**
 * 单个指标磁贴。
 *
 * ⚠️ 高度**故意不写 `h-full`**：它是「内容自适应」的紧凑磁贴，
 * 一旦 `h-full` 就会被同一行/同一列里更高的兄弟节点拉伸，又变回大空卡。
 */
function MetricTile({ title, value, unit, caption, icon: Icon }: MetricTileConfig) {
  return (
    <GlassCard
      className="group p-5"
      contentClassName="p-0 flex flex-col gap-4"
      hover={false}
    >
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary/15 text-[color:var(--text-brand)]">
          <Icon className="h-4 w-4" strokeWidth={2} />
        </span>
        <span className="truncate text-token-body-sm text-[color:var(--text-secondary)]">
          {title}
        </span>
      </div>

      <div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-token-display-metric font-semibold tabular-nums text-[color:var(--text-primary)]">
            <AnimatedNumber value={value} />
          </span>
          <span className="text-token-body-sm text-[color:var(--text-tertiary)]">{unit}</span>
        </div>
        <p className="mt-1.5 text-token-meta text-[color:var(--text-tertiary)]">{caption}</p>
      </div>
    </GlassCard>
  );
}

export function StatsCards({ data, trendData, selectedDays, levelDistribution }: StatsCardsProps) {
  const tiles: MetricTileConfig[] = [
    { title: '总测评次数', value: data.total_count, unit: '次', caption: '累计完成', icon: ClipboardList },
    { title: '平均分数', value: data.average_score, unit: '分', caption: '所有测评平均', icon: TrendingUp },
    { title: '测评频率', value: data.frequency_per_week, unit: '次/周', caption: '每周平均', icon: Calendar },
  ];

  return (
    /*
     * ⚠️ `items-start` 是这一版的关键：网格默认 `align-items: stretch`，会把
     * 矮的那一列**拉伸到与最高列等高** —— 这正是「大空卡」的成因。
     * 改成 `items-start` 后每张卡都是内容自适应高度，
     * **无论数据多少行，都不可能再出现卡内空白**。
     * 代价是两列底边可能不齐，但那是页面背景的留白，观感远好于卡内空洞。
     */
    <div className="grid items-start gap-4 lg:grid-cols-3 lg:gap-5">
      {/* 左：指标磁贴（紧凑） + 等级分布 */}
      <div className="flex flex-col gap-4 lg:col-span-2 lg:gap-5">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:gap-5">
          {tiles.map((tile) => (
            <MetricTile key={tile.title} {...tile} />
          ))}
        </div>
        <LevelDistributionBar data={levelDistribution} />
      </div>

      {/* 右：热力图 */}
      <EmotionHeatmapMiniCard
        data={trendData}
        days={selectedDays}
        className="lg:col-span-1"
      />
    </div>
  );
}

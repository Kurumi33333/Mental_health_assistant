/**
 * 统计卡片组件
 * 显示核心统计数据
 * 
 * 设计优化：
 * - 移除冗余的color属性（StatCard内部已统一使用primary色）
 * - 保持简洁的数据结构
 */
import { ClipboardList, TrendingUp, Calendar } from 'lucide-react';
import { StatCard } from '@/components/common';
import type { StatisticsOverview } from '@/services/api';
import type { TrendDataPoint } from '@/services/api';
import { EmotionHeatmapMiniCard } from './EmotionHeatmapMiniCard';

interface StatsCardsProps {
  data: StatisticsOverview;
  trendData: TrendDataPoint[];
  selectedDays: number;
}

export function StatsCards({ data, trendData, selectedDays }: StatsCardsProps) {
  const cards = [
    {
      title: '总测评次数',
      value: data.total_count,
      subtitle: '累计完成的测评数量',
      icon: ClipboardList,
      description: '了解整体测评情况',
    },
    {
      title: '平均分数',
      value: data.average_score,
      subtitle: '所有测评的平均得分',
      icon: TrendingUp,
      description: '反映总体状态',
    },
    {
      title: '测评频率',
      value: data.frequency_per_week,
      subtitle: '每周平均测评次数',
      icon: Calendar,
      description: '保持规律监测',
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, index) => (
        <StatCard
          key={index}
          index={index}
          title={card.title}
          value={card.value}
          subtitle={card.subtitle}
          icon={card.icon}
          description={card.description}
        />
      ))}
      <EmotionHeatmapMiniCard data={trendData} days={selectedDays} index={3} />
    </div>
  );
}

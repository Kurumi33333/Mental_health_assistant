/**
 * 数据分析页面
 * 展示心理评估数据的可视化分析
 */
import { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { PageHeader, EmptyState, ErrorFallback, PageEntrance, EntrancePart, ChartSkeleton, PieChartSkeleton, StatCardSkeleton } from '@/components/common';
import { api } from '@/services/api';
import type { AnalyticsData } from '@/services/api';
import { TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useApi } from '@/hooks/useApi';

import { AnalyticsFilters } from '@/components/analytics/AnalyticsFilters';
import { StatsCards } from '@/components/analytics/StatsCards';
import { TrendLineChart, LevelPieChart, CategoryBarChart } from '@/components/analytics';

export default function AnalyticsPage() {
  const [selectedDays, setSelectedDays] = useState<number>(30);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // 使用 useApi Hook 简化数据获取
  const { data: analyticsData, isLoading, error } = useApi(
    () => {
      const category = selectedCategory === 'all' ? undefined : selectedCategory;
      return api.getAnalyticsData(selectedDays, category);
    },
    {
      deps: [selectedDays, selectedCategory],
      onError: (err) => {
        console.error('加载分析数据失败:', err);
      }
    }
  );

  const handleDaysChange = (days: number) => setSelectedDays(days);
  const handleCategoryChange = (category: string) => setSelectedCategory(category);

  if (error && !analyticsData) {
    return (
      <MainLayout>
        <div className="container mx-auto px-4 py-6">
          <PageHeader title="数据分析" description="查看您的心理健康评估数据分析" />
          <ErrorFallback error={error} />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-6 h-full overflow-y-auto scrollbar-hide">
        <PageEntrance>
          <PageHeader title="数据分析" description="查看您的心理健康评估数据分析" />

          <div className="mt-8 pb-20 relative min-h-[500px]">
            <EntrancePart delay={100}>
              <div className={cn("transition-opacity duration-300", isLoading ? "opacity-60 pointer-events-none" : "opacity-100")}>
                <AnalyticsFilters
                  selectedDays={selectedDays}
                  selectedCategory={selectedCategory}
                  onDaysChange={handleDaysChange}
                  onCategoryChange={handleCategoryChange}
                />
              </div>
            </EntrancePart>

            <div className="mt-8">
              {isLoading && !analyticsData ? (
                <EntrancePart delay={200} type="fade">
                  <div className="space-y-8">
                    {/* 统计卡片骨架 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      {[1, 2, 3, 4].map((i) => (
                        <StatCardSkeleton key={i} />
                      ))}
                    </div>

                    {/* 图表骨架 */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      <ChartSkeleton />
                      <PieChartSkeleton />
                    </div>

                    <ChartSkeleton />
                  </div>
                </EntrancePart>
              ) : !analyticsData || analyticsData.overview.total_count === 0 ? (
                <EntrancePart delay={200} type="zoom">
                  <EmptyState icon={TrendingUp} title="暂无测评数据" description="完成一次心理评估测试后，这里将为您展示深度的数据洞察" />
                </EntrancePart>
              ) : (
                <div className="space-y-8">
                  <EntrancePart delay={200}>
                    <StatsCards data={analyticsData.overview} />
                  </EntrancePart>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <EntrancePart delay={300}>
                      <TrendLineChart data={analyticsData.trend_data} />
                    </EntrancePart>
                    <EntrancePart delay={400}>
                      <LevelPieChart data={analyticsData.level_distribution} />
                    </EntrancePart>
                  </div>

                  <EntrancePart delay={500}>
                    <CategoryBarChart data={analyticsData.category_comparison} />
                  </EntrancePart>
                </div>
              )}

              {analyticsData && isLoading && (
                <div className="absolute top-0 right-0 z-20">
                  <div className="flex items-center gap-2 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-medium animate-pulse">
                    <div className="w-2 h-2 border border-primary border-t-transparent rounded-full animate-spin" />
                    同步中...
                  </div>
                </div>
              )}
            </div>
          </div>
        </PageEntrance>
      </div>
    </MainLayout>
  );
}

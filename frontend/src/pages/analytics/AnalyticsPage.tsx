/**
 * 数据分析页面
 * 展示心理评估数据的可视化分析
 */
import { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { PageHeader, EmptyState, ErrorFallback, PageEntrance, EntrancePart } from '@/components/common';
import { api } from '@/services/api';

import { TrendingUp } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

import { AnalyticsFilters } from '@/components/analytics/AnalyticsFilters';
import { StatsCards } from '@/components/analytics/StatsCards';
import { TrendLineChart, LevelPieChart, CategoryBarChart } from '@/components/analytics';

export default function AnalyticsPage() {
  const [selectedDays, setSelectedDays] = useState<number>(30);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // 使用 TanStack Query 获取分析数据
  const { data: analyticsData, isLoading, error } = useQuery({
    queryKey: ['analyticsData', selectedDays, selectedCategory],
    queryFn: () => {
      const category = selectedCategory === 'all' ? undefined : selectedCategory;
      return api.getAnalyticsData(selectedDays, category);
    },
  });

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

          <div className="mt-8 pb-20">
            <EntrancePart delay={100}>
              <AnalyticsFilters
                selectedDays={selectedDays}
                selectedCategory={selectedCategory}
                onDaysChange={setSelectedDays}
                onCategoryChange={setSelectedCategory}
              />
            </EntrancePart>

            <div className="mt-8">
              {!analyticsData || analyticsData.overview.total_count === 0 ? (
                !isLoading && <EmptyState icon={TrendingUp} title="暂无测评数据" description="完成一次心理评估测试后，这里将为您展示深度的数据洞察" />
              ) : (
                <div className="space-y-8">
                  <StatsCards data={analyticsData.overview} />
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <TrendLineChart data={analyticsData.trend_data} />
                    <LevelPieChart data={analyticsData.level_distribution} />
                  </div>
                  <CategoryBarChart data={analyticsData.category_comparison} />
                </div>
              )}
            </div>
          </div>
        </PageEntrance>
      </div>
    </MainLayout>
  );
}

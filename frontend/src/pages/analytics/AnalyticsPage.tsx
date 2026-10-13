/**
 * 数据分析页面
 * 展示心理评估数据的可视化分析
 */
import { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { PageHeader, EmptyState, ErrorFallback, LoadingState, PageEntrance, EntrancePart, RevealList, RevealListItem, PageScroll, StateSwap, WarmTrendIcon } from '@/components/common';
import { api } from '@/services/api';

import { AlertCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

import { AnalyticsFilters } from '@/components/analytics/AnalyticsFilters';
import { StatsCards } from '@/components/analytics/StatsCards';
import { TrendLineChart } from '@/components/analytics';

export default function AnalyticsPage() {
  const [selectedDays, setSelectedDays] = useState<number>(365);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // 使用 TanStack Query 获取分析数据
  const { data: analyticsData, isLoading, isFetching, error } = useQuery({
    queryKey: ['analyticsData', selectedDays, selectedCategory],
    queryFn: () => {
      const category = selectedCategory === 'all' ? undefined : selectedCategory;
      return api.getAnalyticsData(selectedDays, category);
    },
  });

  if (error && !analyticsData) {
    return (
      <MainLayout>
        <PageScroll>
          <div className="mx-auto w-full max-w-6xl px-4 py-6">
            <PageEntrance>
              <PageHeader title="数据分析" description="查看您的心理健康评估数据分析" />
              <ErrorFallback error={error} />
            </PageEntrance>
          </div>
        </PageScroll>
      </MainLayout>
    );
  }

  const totalCount = analyticsData?.overview.total_count ?? 0;
  const trendPoints = analyticsData?.trend_data.length ?? 0;
  const hasSufficientData = totalCount >= 3 && trendPoints >= 3;

  return (
    <MainLayout>
      <PageScroll>
        <div className="mx-auto w-full max-w-6xl px-4 py-6">
          <PageEntrance>
            <PageHeader title="数据分析" description="查看您的心理健康评估数据分析" />
            <div className="mt-4 rounded-[var(--radius-lg)] border border-transparent bg-[color:var(--bg-elevated)]/35 px-4 py-3 text-token-body-sm text-[color:var(--text-secondary)]">
              {analyticsData?.privacy_notice ??
                `统计结果默认仅展示近 ${analyticsData?.retention_days ?? 365} 天数据，用于校园心理支持，不用于公开排名。`}
            </div>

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
              {/* 加载 / 空 / 内容 三态同位置切换：统一走 StateSwap，避免内容硬切。
                  注意 key 里带上筛选条件，切换筛选时才会重播一次列表 reveal。 */}
              <StateSwap
                stateKey={
                  isLoading
                    ? 'analytics-loading'
                    : !analyticsData || totalCount === 0
                      ? 'analytics-empty'
                      : `analytics-content-${selectedDays}-${selectedCategory}`
                }
              >
                {isLoading ? (
                  <LoadingState text="正在加载分析数据…" />
                ) : !analyticsData || totalCount === 0 ? (
                  <EmptyState icon={WarmTrendIcon} title="暂无测评数据" description="完成一次心理评估测试后，这里将为您展示深度的数据洞察" />
                ) : (
                  <RevealList className="space-y-8" isFetching={isFetching}>
                    <RevealListItem>
                      <StatsCards
                        data={analyticsData.overview}
                        trendData={analyticsData.trend_data}
                        selectedDays={selectedDays}
                        levelDistribution={analyticsData.level_distribution}
                      />
                    </RevealListItem>
                    {!hasSufficientData && (
                      <RevealListItem>
                        <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border px-4 py-3 text-[color:color-mix(in_oklab,var(--severity-mid)_78%,hsl(var(--foreground)))]"
                          style={{
                            borderColor: 'color-mix(in oklab, var(--severity-mid) 35%, transparent)',
                            backgroundColor: 'color-mix(in oklab, var(--severity-mid) 16%, transparent)',
                          }}
                        >
                          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                          <div className="text-token-body-sm leading-relaxed">
                            当前测评样本较少，图表趋势仅供参考。继续完成测评后可获得更稳定的分析结果。
                          </div>
                        </div>
                      </RevealListItem>
                    )}
                    <RevealListItem emphasis>
                      <TrendLineChart data={analyticsData.trend_data} unifiedData={analyticsData.unified_trend_data} />
                    </RevealListItem>
                  </RevealList>
                )}
              </StateSwap>
            </div>
          </div>
          </PageEntrance>
        </div>
      </PageScroll>
    </MainLayout>
  );
}

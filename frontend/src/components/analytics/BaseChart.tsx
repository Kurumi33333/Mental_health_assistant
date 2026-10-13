/**
 * 图表基础容器组件
 * 提供统一的标题、加载状态和空状态处理
 * 
 * 设计规范：
 * - 圆角：16px (LG级主卡片圆角)
 * - 边框：极低对比度，避免视觉压力
 * - 内边距：适度留白，保证呼吸感
 */
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingState, EmptyState, GlassCard, StateSwap } from '@/components/common';
import { CHART_CONFIG } from '@/lib/analytics-config';

interface BaseChartProps {
  title: string;
  description?: string;
  isLoading?: boolean;
  isEmpty?: boolean;
  emptyText?: string;
  children: ReactNode;
  className?: string;
}

export function BaseChart({
  title,
  description,
  isLoading = false,
  isEmpty = false,
  emptyText = '暂无数据',
  children,
  className = ''
}: BaseChartProps) {
  return (
    <GlassCard
      className={cn("overflow-hidden", className)}
      hover={false}
    >
      <CardHeader className="pb-3">
        <CardTitle className="text-token-title-card font-semibold text-foreground">
          {title}
        </CardTitle>
        {description && (
          <CardDescription className="text-token-body-sm text-muted-foreground mt-1">
            {description}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="pt-2">
        {/* 图表卡片的「加载 / 空 / 有数据」三态同位置切换统一走 StateSwap。
            所有用 BaseChart 的图表卡片（趋势折线、热力图…）自动获得一致的淡入淡出，
            不再出现「转圈直接消失、图表直接砸出来」的硬切。 */}
        <StateSwap stateKey={isLoading ? 'chart-loading' : isEmpty ? 'chart-empty' : 'chart-content'}>
          {isLoading ? (
            <div
              className="flex items-center justify-center"
              style={{ minHeight: CHART_CONFIG.container.minHeight }}
            >
              <LoadingState fill="inline" text="正在加载图表数据…" size="sm" />
            </div>
          ) : isEmpty ? (
            <div
              className="flex items-center justify-center"
              style={{ minHeight: CHART_CONFIG.container.minHeight }}
            >
              <EmptyState title={emptyText} description="完成测评后即可查看数据分析" />
            </div>
          ) : (
            children
          )}
        </StateSwap>
      </CardContent>
    </GlassCard>
  );
}

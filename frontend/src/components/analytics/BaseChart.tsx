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
import { LoadingState, EmptyState, GlassCard } from '@/components/common';
import { useGlassCardSpotlight } from '@/hooks/useGlassCardSpotlight';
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
  const { handlePointerMove, handlePointerLeave } = useGlassCardSpotlight();

  return (
    <GlassCard
      className={cn("glass-card-spotlight overflow-hidden shadow-[var(--shadow-card)]", className)}
      hover={false}
      edgeHighlight={false}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold text-foreground">
          {title}
        </CardTitle>
        {description && (
          <CardDescription className="text-token-body-sm text-muted-foreground mt-1">
            {description}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="pt-2">
        {isLoading ? (
          <div 
            className="flex items-center justify-center" 
            style={{ minHeight: CHART_CONFIG.container.minHeight }}
          >
            <LoadingState text="加载图表数据..." size="sm" />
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
      </CardContent>
    </GlassCard>
  );
}

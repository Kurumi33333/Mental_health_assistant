import { cn } from '@/lib/utils';

/**
 * 图表骨架屏组件
 * 用于图表加载时的占位显示
 * 
 * 设计原则：
 * - 模拟真实图表的结构和布局
 * - 提供流畅的脉冲动画
 * - 适配深色模式
 */
export function ChartSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-xl)] border border-border/60 p-6',
        'bg-gradient-to-br from-card/72 to-card/45 dark:from-card/56 dark:to-card/36',
        'shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* 标题骨架 */}
      <div className="mb-6 space-y-3">
        <div className="h-6 w-1/3 animate-pulse rounded-[var(--radius-md)] bg-muted/70" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-muted/70" />
      </div>

      {/* 图表区域骨架 */}
      <div className="flex h-64 animate-pulse items-end justify-around gap-2 rounded-[var(--radius-lg)] bg-muted/45 p-4">
        {/* 模拟柱状图或折线图 */}
        {[65, 45, 80, 55, 70, 50, 60].map((height, i) => (
          <div
            key={i}
            className="w-full rounded-t bg-muted/70"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * 饼图骨架屏组件
 * 专门用于饼图加载时的占位显示
 */
export function PieChartSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-xl)] border border-border/60 p-6',
        'bg-gradient-to-br from-card/72 to-card/45 dark:from-card/56 dark:to-card/36',
        'shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* 标题骨架 */}
      <div className="mb-6 space-y-3">
        <div className="h-6 w-1/3 animate-pulse rounded-[var(--radius-md)] bg-muted/70" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-muted/70" />
      </div>

      {/* 饼图区域骨架 */}
      <div className="flex items-center justify-center h-64">
        <div className="relative w-48 h-48">
          {/* 模拟饼图圆形 */}
          <div className="absolute inset-0 animate-pulse rounded-full bg-muted/70" />
          {/* 中心空白 */}
          <div className="absolute inset-8 rounded-full bg-background" />
        </div>
      </div>

      {/* 图例骨架 */}
      <div className="mt-6 space-y-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="h-3 w-3 animate-pulse rounded-full bg-muted/70" />
            <div className="h-4 w-24 animate-pulse rounded bg-muted/70" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 统计卡片骨架屏组件
 * 用于统计卡片加载时的占位显示
 */
export function StatCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-lg)] border border-border/60 p-6',
        'bg-gradient-to-br from-card/72 to-card/45 dark:from-card/56 dark:to-card/36',
        'shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* 顶部：图标和标题 */}
      <div className="flex justify-between items-start mb-5 gap-3">
        <div className="h-10 w-10 animate-pulse rounded-[var(--radius-lg)] bg-muted/70" />
        <div className="text-right flex-1 space-y-2">
          <div className="ml-auto h-3 w-20 animate-pulse rounded bg-muted/70" />
          <div className="ml-auto h-2 w-16 animate-pulse rounded bg-muted/70" />
        </div>
      </div>

      {/* 数值区域 */}
      <div className="space-y-2.5 pt-1">
        <div className="h-9 w-24 animate-pulse rounded-[var(--radius-md)] bg-muted/70" />
        <div className="flex items-center gap-2">
          <div className="h-1 w-1 animate-pulse rounded-full bg-muted/70" />
          <div className="h-3 w-32 animate-pulse rounded bg-muted/70" />
        </div>
      </div>
    </div>
  );
}

/**
 * 个人中心页面骨架屏组件
 * 镜像个人中心页面的完整结构，避免加载时 MainLayout 闪烁
 */
export function ProfileSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-6', className)}>
      {/* 页头骨架 */}
      <div className="mb-8 space-y-2">
        <div className="h-8 w-32 animate-pulse rounded-[var(--radius-md)] bg-muted/70" />
        <div className="h-4 w-64 animate-pulse rounded bg-muted/70" />
      </div>

      {/* 个人信息卡片骨架 */}
      <div className="space-y-4 rounded-[var(--radius-xl)] border border-border/60 bg-gradient-to-br from-card/72 to-card/45 p-6 shadow-[var(--shadow-card)] dark:from-card/56 dark:to-card/36">
        <div className="mb-5 h-5 w-20 animate-pulse rounded bg-muted/70" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="h-5 w-5 shrink-0 animate-pulse rounded-full bg-muted/70" />
            <div className="h-4 w-12 animate-pulse rounded bg-muted/70" />
            <div className="ml-auto h-4 max-w-[180px] flex-1 animate-pulse rounded bg-muted/70" />
          </div>
        ))}
      </div>

      {/* 统计卡片骨架 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>

      {/* 测评历史骨架 */}
      <div className="space-y-3 rounded-[var(--radius-xl)] border border-border/60 bg-gradient-to-br from-card/72 to-card/45 p-6 shadow-[var(--shadow-card)] dark:from-card/56 dark:to-card/36">
        <div className="mb-5 h-5 w-20 animate-pulse rounded bg-muted/70" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 animate-pulse rounded-[var(--radius-xl)] bg-muted/45" />
        ))}
      </div>

      {/* 操作按钮骨架 */}
      <div className="flex gap-4 mt-8">
        <div className="h-14 flex-1 animate-pulse rounded-[var(--radius-lg)] bg-muted/70" />
        <div className="h-14 flex-1 animate-pulse rounded-[var(--radius-lg)] bg-muted/70" />
      </div>
    </div>
  );
}

/**
 * 量表卡片骨架屏组件
 * 用于量表卡片加载时的占位显示
 */
export function AssessmentCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-xl)] border border-border/60 p-6',
        'bg-gradient-to-br from-card/72 to-card/45 dark:from-card/56 dark:to-card/36',
        'shadow-[var(--shadow-card)] h-full',
        className
      )}
    >
      {/* 顶部：图标和标题 */}
      <div className="flex items-start gap-3 mb-4">
        <div className="h-8 w-8 animate-pulse rounded bg-muted/70" />
        <div className="flex-1 space-y-2">
          <div className="h-6 w-3/4 animate-pulse rounded-[var(--radius-md)] bg-muted/70" />
        </div>
      </div>

      {/* 描述 */}
      <div className="space-y-2 mb-6">
        <div className="h-4 w-full animate-pulse rounded bg-muted/70" />
        <div className="h-4 w-5/6 animate-pulse rounded bg-muted/70" />
      </div>

      {/* 统计信息 */}
      <div className="flex items-center gap-4 mb-6">
        <div className="h-8 w-28 animate-pulse rounded-[var(--radius-lg)] bg-muted/70" />
        <div className="h-8 w-24 animate-pulse rounded-[var(--radius-lg)] bg-muted/70" />
      </div>

      {/* 按钮 */}
      <div className="h-12 w-full animate-pulse rounded-[var(--radius-lg)] bg-muted/70" />
    </div>
  );
}

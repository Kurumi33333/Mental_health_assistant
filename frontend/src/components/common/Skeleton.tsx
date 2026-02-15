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
        'rounded-2xl border border-black/[0.04] dark:border-white/[0.08] p-6',
        'bg-gradient-to-br from-slate-50/50 to-transparent dark:from-slate-900/30 dark:to-transparent',
        'shadow-sm dark:shadow-none',
        className
      )}
    >
      {/* 标题骨架 */}
      <div className="mb-6 space-y-3">
        <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded-lg w-1/3 animate-pulse" />
        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/2 animate-pulse" />
      </div>

      {/* 图表区域骨架 */}
      <div className="h-64 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse flex items-end justify-around p-4 gap-2">
        {/* 模拟柱状图或折线图 */}
        {[65, 45, 80, 55, 70, 50, 60].map((height, i) => (
          <div
            key={i}
            className="w-full bg-slate-200 dark:bg-slate-700 rounded-t"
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
        'rounded-2xl border border-black/[0.04] dark:border-white/[0.08] p-6',
        'bg-gradient-to-br from-slate-50/50 to-transparent dark:from-slate-900/30 dark:to-transparent',
        'shadow-sm dark:shadow-none',
        className
      )}
    >
      {/* 标题骨架 */}
      <div className="mb-6 space-y-3">
        <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded-lg w-1/3 animate-pulse" />
        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/2 animate-pulse" />
      </div>

      {/* 饼图区域骨架 */}
      <div className="flex items-center justify-center h-64">
        <div className="relative w-48 h-48">
          {/* 模拟饼图圆形 */}
          <div className="absolute inset-0 rounded-full bg-slate-200 dark:bg-slate-700 animate-pulse" />
          {/* 中心空白 */}
          <div className="absolute inset-8 rounded-full bg-white dark:bg-slate-900" />
        </div>
      </div>

      {/* 图例骨架 */}
      <div className="mt-6 space-y-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-slate-200 dark:bg-slate-700 animate-pulse" />
            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-24 animate-pulse" />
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
        'rounded-xl border border-black/[0.04] dark:border-white/[0.08] p-6',
        'bg-gradient-to-br from-slate-50/50 to-transparent dark:from-slate-900/30 dark:to-transparent',
        'shadow-sm dark:shadow-none',
        className
      )}
    >
      {/* 顶部：图标和标题 */}
      <div className="flex justify-between items-start mb-5 gap-3">
        <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-700 animate-pulse" />
        <div className="text-right flex-1 space-y-2">
          <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-20 ml-auto animate-pulse" />
          <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded w-16 ml-auto animate-pulse" />
        </div>
      </div>

      {/* 数值区域 */}
      <div className="space-y-2.5 pt-1">
        <div className="h-9 bg-slate-200 dark:bg-slate-700 rounded-lg w-24 animate-pulse" />
        <div className="flex items-center gap-2">
          <div className="w-1 h-1 rounded-full bg-slate-200 dark:bg-slate-700 animate-pulse" />
          <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-32 animate-pulse" />
        </div>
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
        'rounded-2xl border border-black/[0.04] dark:border-white/[0.08] p-6',
        'bg-gradient-to-br from-slate-50/50 to-transparent dark:from-slate-900/30 dark:to-transparent',
        'shadow-sm dark:shadow-none h-full',
        className
      )}
    >
      {/* 顶部：图标和标题 */}
      <div className="flex items-start gap-3 mb-4">
        <div className="w-8 h-8 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
        <div className="flex-1 space-y-2">
          <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded-lg w-3/4 animate-pulse" />
        </div>
      </div>

      {/* 描述 */}
      <div className="space-y-2 mb-6">
        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-full animate-pulse" />
        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-5/6 animate-pulse" />
      </div>

      {/* 统计信息 */}
      <div className="flex items-center gap-4 mb-6">
        <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded-xl w-28 animate-pulse" />
        <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded-xl w-24 animate-pulse" />
      </div>

      {/* 按钮 */}
      <div className="h-12 bg-slate-200 dark:bg-slate-700 rounded-xl w-full animate-pulse" />
    </div>
  );
}

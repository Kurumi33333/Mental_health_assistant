import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

/** 占位档位：对应「用户此刻看到什么」的三种真实场景 */
type LoadingFill = 'viewport' | 'page' | 'inline';

interface LoadingStateProps {
  text?: string;
  className?: string;
  /** 加载图标尺寸 */
  size?: 'sm' | 'md' | 'lg';
  /**
   * 占位高度档位（默认 'page'）：
   * - `viewport` 路由级 / 整页加载：连页面壳都还没有，撑满视口
   * - `page`     页面内容区加载：页面壳已渲染、依赖数据的那块内容还没到。
   *              同时给 flex-1 和最小高度——作为 MainLayout 内容区（flex 列）的
   *              直接子元素时撑满剩余空间并居中；嵌在普通滚动壳里时退化为最小高度。
   * - `inline`   局部小区域：列表项、图表卡片内部等
   */
  fill?: LoadingFill;
}

const FILL_CLASS_NAMES: Record<LoadingFill, string> = {
  viewport: 'min-h-dvh',
  page: 'flex-1 min-h-[calc(var(--space-10)*6)]',
  inline: 'py-8',
};

/**
 * 全站唯一的加载指示器。
 *
 * 设计原则：
 * - 温和的加载反馈，避免快速旋转带来的视觉压力
 * - 使用柔和的主色调，传达稳定感
 * - 文案引导性强，让用户知道系统在工作
 * - 适度的尺寸，不过度占据视觉注意力
 *
 * 约定（改加载态前请先读这里）：
 * 1. 「居中 + 占位高度」由本组件负责，调用方**不要再自己套
 *    `flex items-center justify-center` 或写 `min-h-[...]`**。
 * 2. 文案统一为「正在加载XX…」（省略号用单个 …）。拿不到具体名词时用默认值。
 * 3. 刷新/筛选/分页等「已有内容」的场景优先**不要**用本组件替换内容，
 *    改用 `RevealList` 的 `isFetching` 做半透明降级（已有内容仍然有效时）。
 *    仅当刷新期间旧内容会显示成错误结果时（例如 keepPreviousData + 客户端二次
 *    筛选会把旧数据过滤成空列表）才替换，并在调用处注释原因。
 */
export function LoadingState({
  text = '正在加载…',
  className,
  size = 'md',
  fill = 'page',
}: LoadingStateProps) {
  const sizeClasses = {
    sm: 'w-5 h-5',
    md: 'w-7 h-7',
    lg: 'w-10 h-10',
  };

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center',
        FILL_CLASS_NAMES[fill],
        className,
      )}
      role="status"
      aria-live="polite"
    >
      {/* 加载图标：使用主色调，适度旋转速度 */}
      <Loader2
        className={`${sizeClasses[size]} mb-3 animate-spin text-[color:var(--text-brand)] motion-reduce:animate-none`}
        strokeWidth={2}
      />

      {/* 加载文案：温和引导 */}
      <p className="text-token-body-sm text-muted-foreground font-medium">
        {text}
      </p>
    </div>
  );
}

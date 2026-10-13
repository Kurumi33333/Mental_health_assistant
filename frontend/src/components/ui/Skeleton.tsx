import type { CSSProperties, HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import styles from './Skeleton.module.css';

export type SkeletonRadius = 'sm' | 'md' | 'lg' | 'pill';

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  /** 宽度（任意 CSS 长度）。省略时撑满容器 */
  width?: string;
  /** 高度（任意 CSS 长度）。省略时用 1em，跟随当前字号 */
  height?: string;
  /** 圆角档位，对应 var(--radius-*) */
  radius?: SkeletonRadius;
  /** 传数字时渲染多行文本骨架，最后一行自动收窄到 60% */
  lines?: number;
  /** 屏幕阅读器朗读的加载文案。省略时整块按装饰性内容隐藏 */
  label?: string;
}

const RADIUS_CLASS: Record<SkeletonRadius, string> = {
  sm: styles.radiusSm,
  md: styles.radiusMd,
  lg: styles.radiusLg,
  pill: styles.radiusPill,
};

/**
 * 骨架屏占位块。
 *
 * 与 LoadingState 的分工（改加载态前请先读这里）：
 * - **LoadingState 仍是全站加载反馈的唯一出口**。形状不固定、或「这里在忙」这件事本身
 *   需要被说清楚的场景（鉴权、提交、路由级、图表），一律继续用它。
 * - **Skeleton 只用于「结构已知且是同构重复行」的列表首屏**（会话列表、量表列表等），
 *   目的是让首屏不要先闪一个转圈再跳成内容，即「骨架先行、内容填入」。它不替代
 *   LoadingState，两者是互补关系。
 * - 刷新 / 筛选 / 翻页等「已有内容仍然有效」的场景两者都不用，走 RevealList 的
 *   isFetching 半透明降级。
 *
 * 视觉参数来自 tokens/tokens.json 的 shared.skeleton（--skeleton-bg），不要写死颜色。
 */
export function Skeleton({
  width,
  height,
  radius = 'md',
  lines,
  label,
  className,
  style,
  ...rest
}: SkeletonProps) {
  const barStyle: CSSProperties = { width, height, ...style };
  const lineCount = typeof lines === 'number' && lines > 0 ? lines : 0;
  /**
   * 传 label 时本组件自己是无障碍状态区；不传时按装饰性内容对屏幕阅读器隐藏，
   * 便于调用方在外面套一层 role="status" 统一播报（避免出现嵌套的 status 区域）。
   */
  const a11yProps = label
    ? { role: 'status' as const, 'aria-label': label }
    : { 'aria-hidden': true as const };

  return (
    <div
      className={cn(lineCount > 0 ? styles.root : undefined, className)}
      {...a11yProps}
      {...rest}
    >
      {label ? <span className={styles.srOnly}>{label}</span> : null}

      {lineCount > 0
        ? Array.from({ length: lineCount }, (_, index) => (
            <div
              key={index}
              aria-hidden
              className={cn(styles.bar, RADIUS_CLASS[radius])}
              style={
                // 最后一行收窄，避免整块看起来像实心方块
                index === lineCount - 1 ? { ...barStyle, width: '60%' } : barStyle
              }
            />
          ))
        : (
          <div aria-hidden className={cn(styles.bar, RADIUS_CLASS[radius])} style={barStyle} />
        )}
    </div>
  );
}

import * as React from 'react';
import { cn } from '@/lib/utils';
import { MOTION_FOUNDATION } from '@/lib/motion-config';

/**
 * Bento 网格（改编自 Aceternity `bento-grid`）。
 *
 * 相对原版的刻意改动：
 * 1. **去掉全部 dark: 分支**。本项目是单一浅色主题（暖纸），保留 dark: 只会
 *    在将来误触发时露出未调校的深色面。
 * 2. 配色换成项目 token（`bg-card` / `border-border` / `shadow-card`），
 *    不写死 `neutral-200` / `white` / `black`。
 * 3. 圆角走 `--radius-lg`，阴影走 `shadow-card` → hover 抬到 `shadow-card-hover`，
 *    与全站卡片 hover 规范一致（**只抬阴影，不做位移**）。
 * 4. 字号走 `.text-token-*`，不用 Tailwind 默认字号（会被门禁 `tailwind-font-size-scale` 拦下）。
 * 5. 去掉原版 `group-hover/bento:translate-x-2` 的横向位移 —— 卡片内文字横移会让
 *    长中文描述在 hover 时抖动，观感差；改为只提亮标题色。
 * 6. `auto-rows` 与列数开放给调用方覆盖。
 */

export interface BentoGridProps {
  children?: React.ReactNode;
  className?: string;
}

export function BentoGrid({ children, className }: BentoGridProps) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-4 md:auto-rows-[15rem] md:grid-cols-3 md:gap-5',
        className,
      )}
    >
      {children}
    </div>
  );
}

export interface BentoGridItemProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  header?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

export function BentoGridItem({
  title,
  description,
  header,
  icon,
  className,
}: BentoGridItemProps) {
  return (
    <div
      className={cn(
        'group/bento row-span-1 flex flex-col justify-between overflow-hidden rounded-[var(--radius-lg)] border border-border bg-card p-5 shadow-card',
        MOTION_FOUNDATION.css.transitions.default,
        'hover:shadow-card-hover',
        className,
      )}
    >
      {header}
      <div className="mt-4">
        <div className="flex items-center gap-2">
          {icon}
          <div className="text-token-title-card font-content font-normal text-[color:var(--text-primary)]">
            {title}
          </div>
        </div>
        {description ? (
          <p className="mt-2.5 text-token-body-sm leading-[1.75] text-[color:var(--text-secondary)]">
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export default BentoGrid;

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { MOTION_FOUNDATION } from '@/lib/motion-config';

interface ActionCardProps {
  icon?: ReactNode;
  label?: ReactNode;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
  children?: ReactNode;
}

/**
 * 高级交互卡片组件 - 支持快速提问、操作按钮等场景
 * 基于 AssessmentCard 的 group-based focus 逻辑
 * 特点：
 * - 方形紧凑布局，视觉品质高
 * - 统一的 group 交互管理
 * - 完全可定制的内容布局
 * - 统一浅色玻璃主题适配
 */
export function ActionCard({
  icon,
  label,
  onClick,
  className,
  disabled = false,
  children,
}: ActionCardProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        // 基础布局：小型垂直四边形，内容居中
        'group relative flex flex-col items-center justify-center gap-2 px-3 py-3 h-auto aspect-[2/3] text-center overflow-hidden',
        // 圆角：统一项目规范
        'rounded-[var(--radius-lg)]',
        // 玻璃态背景（统一协议）
        'glass-surface border-border/65',
        // 过渡效果
        MOTION_FOUNDATION.css.hover.cardSubtle.className,
        // 悬浮效果：背景升亮、边框主色高亮、阴影加深、轻微上浮
        'hover:bg-[var(--glass-bg-hover)] hover:border-primary/35',
        'hover:shadow-[var(--shadow-action-card-hover)]',
        MOTION_FOUNDATION.css.hover.cardSubtle.hover,
        MOTION_FOUNDATION.css.hover.cardSubtle.active,
        // 禁用态
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:border-border/65',
        // 高光效果
        'before:absolute before:inset-0 before:rounded-[var(--radius-lg)] before:bg-gradient-to-b before:from-foreground/[0.04] before:to-transparent before:opacity-0 before:transition-opacity before:motion-duration-normal group-hover:before:opacity-100',
        className
      )}
    >
      {/* 内容层 */}
      {children ? (
        <div className="relative z-10 w-full">{children}</div>
      ) : (
        <>
          {(icon || label) && (
            <div className="relative z-10 flex flex-col items-center gap-2.5">
              {icon && (
                <span className={cn(
                  'text-2xl flex-shrink-0 transition-[transform,color] motion-duration-normal motion-ease-out group-hover:text-primary/90 group-hover:scale-[1.04]',
                  MOTION_FOUNDATION.css.hover.cardSubtle.groupActive,
                )}>
                  {icon}
                </span>
              )}
              {label && (
                <span className={cn(
                  'text-token-body-sm font-semibold text-foreground/75 group-hover:text-foreground transition-[color,transform,opacity] motion-duration-fast motion-ease-out leading-tight group-hover:-translate-y-px',
                  MOTION_FOUNDATION.css.hover.cardSubtle.groupActive,
                )}>
                  {label}
                </span>
              )}
            </div>
          )}
        </>
      )}

      {/* 点击反馈 */}
      <div className="absolute inset-0 bg-primary/0 group-active:bg-primary/5 rounded-[var(--radius-lg)] transition-colors motion-duration-fast pointer-events-none" />
    </Button>
  );
}

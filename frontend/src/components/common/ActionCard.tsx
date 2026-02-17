import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface ActionCardProps {
  icon?: ReactNode;
  label?: ReactNode;
  onClick?: () => void;
  className?: string;
  animationDelay?: number;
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
 * - 深浅色主题适配
 */
export function ActionCard({
  icon,
  label,
  onClick,
  className,
  animationDelay = 0,
  disabled = false,
  children,
}: ActionCardProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        // 基础布局：小型垂直四边形，内容居中
        'group relative flex flex-col items-center justify-center gap-2 px-3 py-3 h-auto aspect-[2/3] text-center overflow-hidden',
        // 圆角：统一项目规范
        'rounded-[var(--radius-lg)]',
        // 玻璃态背景
        'bg-white/50 dark:bg-white/[0.05] backdrop-blur-md',
        // 边框
        'border border-black/[0.06] dark:border-white/[0.08]',
        // 过渡效果
        'transition-all duration-300 ease-out',
        // 悬浮效果：背景升亮、边框主色高亮、阴影加深、轻微上浮
        'hover:bg-white/70 dark:hover:bg-white/[0.08]',
        'hover:border-primary/30 dark:hover:border-primary/40',
        'hover:shadow-[0_0_0_3px_hsl(var(--primary-hue)_45%_45%/0.15),0_8px_16px_rgba(0,0,0,0.12)] hover:-translate-y-1',
        'dark:hover:shadow-[0_0_0_3px_hsl(var(--primary-hue)_45%_45%/0.20),0_8px_16px_rgba(0,0,0,0.32)] dark:hover:-translate-y-1',
        // 禁用态
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:border-black/[0.06] dark:disabled:hover:border-white/[0.08]',
        // 高光效果
        'before:absolute before:inset-0 before:rounded-[var(--radius-lg)] before:bg-gradient-to-b before:from-white/[0.08] before:to-transparent before:opacity-0 group-hover:before:opacity-100 before:transition-opacity before:duration-300',
        className
      )}
      style={{
        animationDelay: `${animationDelay}ms`,
      }}
    >
      {/* 内容层 */}
      {children ? (
        <div className="relative z-10 w-full">{children}</div>
      ) : (
        <>
          {(icon || label) && (
            <div className="relative z-10 flex flex-col items-center gap-2.5">
              {icon && (
                <span className="text-2xl flex-shrink-0 transition-all duration-300 group-hover:text-primary/90">
                  {icon}
                </span>
              )}
              {label && (
                <span className="text-sm font-semibold text-foreground/75 group-hover:text-foreground transition-colors duration-200 leading-tight">
                  {label}
                </span>
              )}
            </div>
          )}
        </>
      )}

      {/* 点击反馈 */}
      <div className="absolute inset-0 bg-primary/0 group-active:bg-primary/5 rounded-[var(--radius-lg)] transition-colors duration-150 pointer-events-none" />
    </button>
  );
}

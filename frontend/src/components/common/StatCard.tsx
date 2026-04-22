import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { GlassCard } from '@/components/common/GlassCard';
import { MOTION_FOUNDATION, FRAMER_MOTION } from '@/lib/motion-config';

interface StatCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  value: number | string;
  subtitle: string;
  className?: string;
  /** 动画入场延迟索引（可选） */
  index?: number;
}

/**
 * 现代版统计卡片组件 (Refactored)
 * 
 * 优化点：
 * 1. 样式系统融合: 完全采用 <GlassCard> 作为底层物理容器。
 * 2. 动效解耦: 为 wrapper 增加 `animate-in` 以获得稳定的级联进入动画。
 * 3. 视觉降噪: 弱化标题文本对比度，把最高对比度留给核心数据。
 */
export function StatCard({
  icon: Icon,
  title,
  description,
  value,
  subtitle,
  className,
  index = 0,
}: StatCardProps) {
  return (
    <div
      className="animate-in fade-in slide-in-from-bottom-4 fill-mode-both h-full"
      style={{
        animationDuration: MOTION_FOUNDATION.time.durationMs.normal,
        animationDelay: `${index * FRAMER_MOTION.stagger.analyticsCardDelayMs}ms`,
      }}
    >
      <GlassCard 
        className={cn("p-5 sm:p-6 group h-full justify-between", className)}
        contentClassName="p-0 flex flex-col h-full"
      >
        {/* 顶部：图标与标题区域 */}
        <header className="flex justify-between items-start mb-6 gap-3">
          {/* 交互反馈容器 */}
          <div className={cn(
            'flex-shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-[var(--radius-md)] bg-primary/10 text-primary group-hover:bg-primary/20',
            MOTION_FOUNDATION.css.hover.cardSubtle.className,
            'group-hover:scale-[1.06] group-hover:-translate-y-px group-active:scale-[0.985]'
          )}>
            <Icon className="w-5 h-5 transition-[transform,color] motion-duration-normal motion-ease-out group-hover:scale-[1.08] group-active:scale-[0.98]" strokeWidth={2} />
          </div>
          
          {/* 标题 */}
          <div className="text-right flex-1 min-w-0">
            <h4 className="text-token-meta font-semibold uppercase tracking-wider text-muted-foreground/80 truncate">
              {title}
            </h4>
            <p className="text-token-meta font-medium text-muted-foreground/50 mt-1 line-clamp-1">
              {description}
            </p>
          </div>
        </header>

        {/* 数值与副标题区域 */}
        <div className="space-y-2 mt-auto">
          {/* 数据展示：极强的视觉冲击力 */}
          <div className="text-[2.25rem] sm:text-[2.5rem] leading-none font-bold tracking-tighter text-foreground tabular-nums">
            {value}
          </div>
          
          {/* 副标题：以微量点缀作为进度暗示 */}
          <div className="flex items-center gap-2 text-token-meta font-medium text-muted-foreground/70">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary/60 flex-shrink-0 shadow-[var(--shadow-stat-indicator)]" />
            <span className="truncate">{subtitle}</span>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}



import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { GlassCard } from '@/components/common/GlassCard';
import { MOTION_FOUNDATION, FRAMER_MOTION } from '@/lib/motion-config';
import { useGlassCardSpotlight } from '@/hooks/useGlassCardSpotlight';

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
  const { handlePointerMove, handlePointerLeave } = useGlassCardSpotlight();

  return (
    <div
      className="animate-in fade-in slide-in-from-bottom-4 fill-mode-both h-full"
      style={{
        animationDuration: MOTION_FOUNDATION.time.durationMs.normal,
        animationDelay: `${index * FRAMER_MOTION.stagger.analyticsCardDelayMs}ms`,
      }}
    >
      <GlassCard 
        className={cn("glass-card-spotlight p-6 group h-full justify-between", className)}
        contentClassName="p-0 flex flex-col h-full"
        hover={false}
        edgeHighlight={false}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        {/* 顶部：图标与标题区域 */}
        <header className="flex items-start gap-4 mb-4">
          <div className={cn(
            'flex-shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-[var(--radius-lg)] bg-primary/10 text-primary group-hover:bg-primary/20',
            MOTION_FOUNDATION.css.hover.cardSubtle.className,
            'group-hover:scale-[1.06] group-hover:-translate-y-px group-active:scale-[0.985]'
          )}>
            <Icon className="w-5 h-5 transition-[transform,color] motion-duration-normal motion-ease-out group-hover:scale-[1.08] group-active:scale-[0.98]" strokeWidth={2} />
          </div>

          <div className="flex-1 min-w-0 mt-1">
            <h3 className="truncate text-lg font-semibold text-foreground/90 transition-[color,transform] motion-duration-normal motion-ease-out group-hover:text-primary group-hover:-translate-y-px">
              {title}
            </h3>
            <p className="text-token-body-sm leading-relaxed text-muted-foreground/80 mt-2 line-clamp-2">
              {description}
            </p>
          </div>
        </header>

        <div className="flex-1 mt-auto">
          <div className="text-[2.25rem] sm:text-[2.5rem] leading-none font-bold tracking-tighter text-foreground tabular-nums">
            {value}
          </div>

          <div className="mt-4 flex items-center gap-2 text-token-meta font-medium text-muted-foreground/70">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary/60 flex-shrink-0 shadow-[var(--shadow-stat-indicator)]" />
            <span className="truncate">{subtitle}</span>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}



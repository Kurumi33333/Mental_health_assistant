import { ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/common/GlassCard';
import { AssessmentInfoBadges } from './AssessmentInfoBadges';
import { cn } from '@/lib/utils';
import { MOTION_FOUNDATION } from '@/lib/motion-config';
import { useGlassCardSpotlight } from '@/hooks/useGlassCardSpotlight';

export interface AssessmentCardProps {
  /** 量表ID */
  id: number;
  /** 量表名称 */
  title: string;
  /** 量表描述 */
  description: string;
  /** 量表分类 */
  category: string;
  /** 题目数量 */
  questionCount: number;
  /** 预计时长 */
  duration?: string;
  /** 分类图标（emoji 或文字） */
  categoryIcon?: string;
  /** 卡片自定义类名 */
  className?: string;
  /** 点击开始测评的回调函数 */
  onStart: (id: number) => void;
}

/**
 * 现代版量表卡片组件 (Refactored)
 * 
 * 优化点：
 * 1. 样式复用: 收敛大量零散的 hardcode tailwind 到 <GlassCard> 中，保证统一微质感。
 * 2. 和谐动效: 入场 reveal 交由上层列表容器统一编排，组件内部只保留 hover 反馈。
 * 3. 视觉呼吸感: 合理调配内联间距与文本层级。
 */
export function AssessmentCard({
  id,
  title,
  description,
  questionCount,
  duration = '约 2-3 分钟',
  categoryIcon,
  className,
  onStart,
}: AssessmentCardProps) {
  const { handlePointerMove, handlePointerLeave } = useGlassCardSpotlight();

  return (
    <GlassCard
      className={cn("glass-card-spotlight p-6 group h-full", className)}
      contentClassName="p-0"
      hover={false}
      edgeHighlight={false}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
        {/* 顶部：分类图标和标题 */}
        <header className="flex items-start gap-4 mb-4">
          {categoryIcon && (
            <div className={cn(
              'flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-[var(--radius-lg)] bg-primary/10 text-2xl',
              MOTION_FOUNDATION.css.hover.cardSubtle.className,
              MOTION_FOUNDATION.css.hover.cardSubtle.hover,
              MOTION_FOUNDATION.css.hover.cardSubtle.groupActive,
            )}>
              {categoryIcon}
            </div>
          )}
          <div className="flex-1 min-w-0 mt-1">
            <h3 className={cn(
              'truncate text-lg font-semibold text-foreground/90 transition-[color,transform] motion-duration-normal motion-ease-out group-hover:text-primary group-hover:-translate-y-px',
              MOTION_FOUNDATION.css.hover.cardSubtle.groupActive,
            )}>
              {title}
            </h3>
          </div>
        </header>

        {/* 描述 - 限制2行，保证高度一致性 */}
        <p className="mb-6 line-clamp-2 text-token-body-sm leading-relaxed text-muted-foreground/80 flex-shrink-0">
          {description}
        </p>

        {/* 统计信息 - 占据剩余空间，推动底部按钮到底部 */}
        <div className="flex-1 mt-auto">
          <AssessmentInfoBadges
            duration={duration}
            questionCount={questionCount}
          />
        </div>

        {/* 底部：操作按钮 */}
        <Button
          variant="cta"
          className="w-full mt-6 h-11"
          onClick={() => onStart(id)}
        >
          <ClipboardList className="w-4 h-4 mr-2" />
          开始测评
        </Button>
    </GlassCard>
  );
}

import { Button } from '@/components/ui/button';
import { CometCard } from '@/components/ui/comet-card';
import { AssessmentInfoBadges } from './AssessmentInfoBadges';
import { cn } from '@/lib/utils';
import { MOTION_FOUNDATION } from '@/lib/motion-config';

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
 * 现代版量表卡片组件 (Comet Card)
 *
 * 优化点：
 * 1. 3D 交互: 使用 Aceternity CometCard 提供 perspective tilt 浮起效果。
 * 2. 样式复用: 内部使用标准卡片样式，所有颜色走项目 token。
 * 3. 和谐动效: 入场 reveal 交由上层列表容器统一编排，组件内部保留 hover 微反馈。
 * 4. 视觉呼吸感: 合理调配内联间距与文本层级。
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
  return (
    <CometCard className={cn('h-full', className)}>
      <div className="rounded-[var(--radius-xl)] border bg-card p-6 flex flex-col h-full group transition-[box-shadow,border-color] motion-duration-normal motion-ease-out hover:border-[color:var(--border-emphasis)] hover:shadow-card-hover">
        {/* 顶部：分类图标和标题 */}
        <header className="flex items-start gap-4 mb-4">
          {categoryIcon && (
            <div className={cn(
              'flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-[var(--radius-lg)] bg-primary/10 text-token-icon-md',
              MOTION_FOUNDATION.css.hover.cardSubtle.className,
              MOTION_FOUNDATION.css.hover.cardSubtle.hover,
              MOTION_FOUNDATION.css.hover.cardSubtle.groupActive,
            )}>
              {categoryIcon}
            </div>
          )}
          <div className="flex-1 min-w-0 mt-1">
            <h3 className={cn(
              'truncate text-token-title-card font-semibold text-foreground/90 transition-transform motion-duration-normal motion-ease-out group-hover:-translate-y-px',
              MOTION_FOUNDATION.css.hover.cardSubtle.groupActive,
            )}>
              {title}
            </h3>
          </div>
        </header>

        {/*
          描述限 3 行（原来是 2 行），并**固定预留 3 行高度**。
          - 后端下发的描述是 26–52 个汉字，最小卡宽 320px、`p-6` 后正文可用约 272px，
            14px 字号一行约 19 字 → 52 字的 PHQ-9 会被截成「…用于评估过去两周内…」。
          - `min-h` 用 `em`（3 × `leading-relaxed` 1.625 = 4.875em）而不是 px，
            这样它跟着字号 token 走；若不预留，同排卡片里描述 2 行 / 3 行的徽章行会错位。
        */}
        <p className="mb-6 line-clamp-3 min-h-[4.875em] text-token-body-sm leading-relaxed text-muted-foreground flex-shrink-0">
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
          className="mt-6 w-full"
          onClick={() => onStart(id)}
        >
          开始
        </Button>
      </div>
    </CometCard>
  );
}

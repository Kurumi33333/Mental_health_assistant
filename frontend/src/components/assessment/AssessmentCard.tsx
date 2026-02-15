import { ClipboardList } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AssessmentInfoBadges } from './AssessmentInfoBadges';
import { cn } from '@/lib/utils';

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
  /** 入场动画延迟索引 */
  index?: number;
}

/**
 * 通用量表卡片组件
 * 
 * 设计原则：
 * - 高度复用：适配不同场景（列表页、推荐卡片等）
 * - 信息清晰：标题、描述、统计信息层级分明
 * - 交互友好：微妙的悬浮效果和动画反馈
 * - 响应式布局：自适应不同屏幕尺寸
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
  index = 0,
}: AssessmentCardProps) {
  return (
    <Card
      className={cn(
        // 基础样式：圆角和边框
        'rounded-2xl border-black/[0.04] dark:border-white/[0.08] overflow-hidden',
        // 玻璃态背景
        'bg-gradient-to-br from-slate-50/50 to-transparent dark:from-slate-900/30 dark:to-transparent backdrop-blur-sm',
        // 阴影和过渡效果
        'shadow-sm dark:shadow-none transition-all duration-500 ease-out group h-full',
        // 悬浮效果：阴影加深、边框高亮、轻微上浮
        'hover:shadow-xl dark:hover:shadow-lg hover:shadow-primary/20 hover:-translate-y-1',
        'hover:border-primary/20 dark:hover:border-primary/30',
        className
      )}
      style={{
        animationDelay: `${index * 50}ms`,
      }}
    >
      <CardContent className="p-6 flex flex-col h-full">
        {/* 顶部：分类图标和标题 */}
        <div className="flex items-start gap-3 mb-4">
          {categoryIcon && (
            <span className="text-2xl flex-shrink-0 filter group-hover:brightness-125 transition-all text-shadow-sm">
              {categoryIcon}
            </span>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg text-slate-900 dark:text-slate-50 truncate group-hover:text-primary transition-colors">
              {title}
            </h3>
          </div>
        </div>

        {/* 描述 */}
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 line-clamp-2 flex-shrink-0">
          {description}
        </p>

        {/* 统计信息 - 占据剩余空间 */}
        <div className="flex-1">
          <AssessmentInfoBadges
            duration={duration}
            questionCount={questionCount}
          />
        </div>

        {/* 底部：操作按钮 */}
        <Button
          className={cn(
            'w-full mt-4 rounded-xl py-6',
            'bg-primary/10 text-primary border border-primary/20',
            'hover:bg-primary hover:text-primary-foreground',
            'transition-all duration-500 shadow-none hover:shadow-xl hover:shadow-primary/20'
          )}
          onClick={() => onStart(id)}
        >
          <ClipboardList className="w-4 h-4 mr-2" />
          开始测评
        </Button>
      </CardContent>
    </Card>
  );
}

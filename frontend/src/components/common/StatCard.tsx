import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';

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
 * 统计卡片组件 - 现代 SaaS 仪表盘风格
 * 
 * 设计原则：
 * - 极简主义：弱化装饰性元素，强调数据本身
 * - 精致的微差感：精心调控阴影和边框，营造高级感
 * - 避免过度动画和强烈交互反馈（降低心理负担）
 * - 清晰的信息层级：图标、标题、数值的关系协调
 * - 现代悬浮效果：轻柔的阴影变化，不使用缩放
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
    <Card
      className={cn(
        // 基础样式：统一圆角（8px）和极细边框
        "rounded-xl border-black/[0.04] dark:border-white/[0.08] overflow-hidden bg-gradient-to-br from-slate-50/50 to-transparent dark:from-slate-900/30 dark:to-transparent",
        // 基础阴影：极轻的阴影营造高级感
        "shadow-sm dark:shadow-none",
        // 高级交互反馈：背景渐进填充、阴影绽放、上浮效果、颜色反转
        "transition-all duration-500 ease-out group",
        "hover:shadow-xl dark:hover:shadow-lg hover:shadow-primary/20 hover:-translate-y-1",
        "hover:border-primary/20 dark:hover:border-primary/30",
        className
      )}
      style={{
        animationDelay: `${index * 50}ms`,
      }}
    >
      <CardContent className="p-6">
        {/* 顶部：图标与标题区域 */}
        <div className="flex justify-between items-start mb-5 gap-3">
          {/* 图标容器：浅绿色底纹 + 深绿色图标，在卡片hover时深化 */}
          <div className="flex-shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-xl bg-primary/15 dark:bg-primary/20 text-primary transition-all duration-500 group-hover:bg-primary/25 dark:group-hover:bg-primary/35">
            <Icon className="w-5 h-5 transition-all duration-500 group-hover:brightness-125" strokeWidth={2} />
          </div>
          
          {/* 标题与描述 */}
          <div className="text-right flex-1">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 uppercase tracking-wider letter-spacing">
              {title}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
              {description}
            </p>
          </div>
        </div>

        {/* 数值区域：强化数据展示 */}
        <div className="space-y-2 pt-1">
          <div className="text-[2.5rem] leading-none font-bold tracking-tighter text-slate-900 dark:text-slate-50 tabular-nums">
            {value}
          </div>
          
          {/* 副标题：优化视觉层级 */}
          <div className="flex items-center gap-2 text-[0.75rem] text-slate-500 dark:text-slate-400">
            <span className="inline-block w-1 h-1 rounded-full bg-primary/50 flex-shrink-0" />
            <span className="truncate">{subtitle}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

import { type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

/**
 * 空状态组件
 * 
 * 设计原则：
 * - 温和的视觉呈现，避免强烈的"空"的感觉
 * - 使用低对比度图标，减少心理压力
 * - 文案温和、非命令式，传达"没关系，可以慢慢来"的感觉
 * - 图标尺寸适中（48px），不过度强调空状态
 */
export function EmptyState({
  icon: Icon,
  title = '暂无数据',
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`text-center py-12 ${className}`}>
      {/* 图标：低对比度，温和呈现 */}
      {Icon && (
        <div className="flex justify-center mb-4">
          <div className="p-4 rounded-[var(--radius-xl)] bg-muted/30">
            <Icon 
              className="w-12 h-12 text-muted-foreground/30" 
              strokeWidth={1.5}
            />
          </div>
        </div>
      )}
      
      {/* 标题：温和非命令式 */}
      <p className="text-token-body-sm font-medium text-muted-foreground mb-1.5">
        {title}
      </p>
      
      {/* 描述：辅助信息，引导但不施压 */}
      {description && (
        <p className="text-token-meta text-muted-foreground/70 max-w-[280px] mx-auto leading-relaxed">
          {description}
        </p>
      )}
      
      {/* 操作按钮区域 */}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

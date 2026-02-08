import { ReactNode } from 'react';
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
 * 用于显示"暂无数据"等空状态，提供一致的视觉效果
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
      {Icon && (
        <Icon className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
      )}
      <p className="text-muted-foreground text-sm mb-2">{title}</p>
      {description && (
        <p className="text-xs text-muted-foreground/60 mb-4">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

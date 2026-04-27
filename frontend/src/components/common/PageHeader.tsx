import { type ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

/**
 * 页面标题组件
 * 统一的页面标题样式，支持自定义动作按钮
 */
export function PageHeader({ title, description, action, className = '' }: PageHeaderProps) {
  return (
    <div className={`mb-8 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between ${className}`}>
      <div className="min-w-0">
        <h1 className="mb-2 text-[length:var(--font-size-chat-message)] font-semibold tracking-tight text-[color:var(--text-primary)]">{title}</h1>
        {description && (
          <p className="text-token-body-sm leading-relaxed text-[color:var(--text-secondary)]">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0 sm:ml-4">{action}</div>}
    </div>
  );
}

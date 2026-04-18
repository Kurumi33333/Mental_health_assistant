import type { LucideIcon } from 'lucide-react';

interface InfoItemProps {
  icon: LucideIcon;
  label: string;
  value: string;
  className?: string;
}

/**
 * 信息展示项组件
 * 用于展示标签+值的信息，如姓名、邮箱等
 */
export function InfoItem({ icon: Icon, label, value, className = '' }: InfoItemProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="flex h-8 w-8 flex-none items-center justify-center rounded-[var(--radius-lg)] border border-border/55 bg-accent/35 transition-colors group-hover:bg-primary/10">
        <Icon className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-token-meta text-muted-foreground/60 uppercase tracking-wider font-semibold mb-0.5">{label}</div>
        <div className="font-semibold text-token-body-sm truncate">{value}</div>
      </div>
    </div>
  );
}

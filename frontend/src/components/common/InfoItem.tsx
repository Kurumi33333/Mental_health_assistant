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
      <Icon className="w-5 h-5 text-muted-foreground" />
      <div>
        <div className="text-xs text-muted-foreground mb-1">{label}</div>
        <div className="font-medium">{value}</div>
      </div>
    </div>
  );
}

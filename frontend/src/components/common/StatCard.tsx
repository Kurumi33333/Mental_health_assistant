import type { LucideIcon } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface StatCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  value: number | string;
  subtitle: string;
  className?: string;
}

/**
 * 统计卡片组件
 * 用于显示统计数据，如对话次数、测评次数等
 */
export function StatCard({
  icon: Icon,
  title,
  description,
  value,
  subtitle,
  className = '',
}: StatCardProps) {
  return (
    <Card className={`border border-border ${className}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="w-5 h-5" />
          {title}
        </CardTitle>
        <CardDescription className="text-sm">{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold mb-2 text-primary">{value}</div>
        <div className="text-sm text-muted-foreground">{subtitle}</div>
      </CardContent>
    </Card>
  );
}

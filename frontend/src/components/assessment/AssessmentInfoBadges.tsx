import { Clock, FileText } from 'lucide-react';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';

interface AssessmentInfoBadgesProps {
  duration?: string;
  questionCount?: number;
}

/**
 * 量表信息徽章组件
 * 显示测评的时长和题量信息
 */
export function AssessmentInfoBadges({
  duration = '约 2-3 分钟',
  questionCount = 10
}: AssessmentInfoBadgesProps) {
  return (
    <div className="flex items-center gap-4 text-token-meta text-muted-foreground mb-6">
      {/* 时长提示 */}
      <div className="flex items-center gap-2 rounded-[var(--radius-lg)] border border-border/55 bg-accent/38 px-3 py-2">
        <Clock className="w-4 h-4 text-[color:var(--text-brand)]" />
        <span className="font-medium">{duration}</span>
      </div>

      {/* 题量提示 */}
      <div className="flex items-center gap-2 rounded-[var(--radius-lg)] border border-border/55 bg-accent/38 px-3 py-2">
        <FileText className="w-4 h-4 text-[color:var(--text-brand)]" />
        <span className="font-medium"><AnimatedNumber value={questionCount} /> 道题</span>
      </div>
    </div>
  );
}

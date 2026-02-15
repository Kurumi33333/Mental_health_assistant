import { Clock, FileText } from 'lucide-react';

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
    <div className="flex items-center gap-4 text-xs text-muted-foreground/80 mb-6">
      {/* 时长提示 */}
      <div className="flex items-center gap-1.5 bg-black/[0.03] dark:bg-white/[0.04] px-2.5 py-1.5 rounded-xl border border-black/[0.02] dark:border-white/[0.02]">
        <Clock className="w-3.5 h-3.5 text-primary/60" />
        <span className="font-medium">{duration}</span>
      </div>

      {/* 题量提示 */}
      <div className="flex items-center gap-1.5 bg-black/[0.03] dark:bg-white/[0.04] px-2.5 py-1.5 rounded-xl border border-black/[0.02] dark:border-white/[0.02]">
        <FileText className="w-3.5 h-3.5 text-primary/60" />
        <span className="font-medium">{questionCount} 道题</span>
      </div>
    </div>
  );
}

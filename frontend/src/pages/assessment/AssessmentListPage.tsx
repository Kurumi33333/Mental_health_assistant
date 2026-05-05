import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ClipboardList, AlertCircle } from 'lucide-react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { api } from '@/services/api';
import { PageHeader, EmptyState, PageEntrance, RevealList, RevealListItem, LoadingState } from '@/components/common';
import { AssessmentCard } from '@/components/assessment';
import { getCategoryIcon } from '@/lib/assessment-constants';
import { FRAMER_MOTION } from '@/lib/motion-config';

export default function AssessmentListPage() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);
  const [selectedTrack, setSelectedTrack] = useState<string | undefined>(undefined);
  const [showTipsDialog, setShowTipsDialog] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);

  // 使用 TanStack Query 获取量表列表
  const { data: rawTemplates, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['assessmentTemplates', selectedCategory, selectedTrack],
    queryFn: () => api.getAssessmentTemplates(selectedCategory, selectedTrack),
    placeholderData: keepPreviousData,
  });

  const templates = useMemo(() => rawTemplates ?? [], [rawTemplates]);
  const visibleTemplates = useMemo(
    () => templates.filter((template) => {
      if (selectedCategory && template.category !== selectedCategory) return false;
      if (selectedTrack && template.track !== selectedTrack) return false;
      return true;
    }),
    [selectedCategory, selectedTrack, templates]
  );
  const filterKey = `${selectedCategory ?? 'all'}-${selectedTrack ?? 'all'}`;
  const shouldShowFilterLoading = isFetching && !isLoading;

  const handleStartAssessment = (templateId: number) => {
    setSelectedTemplateId(templateId);
    setShowTipsDialog(true);
  };

  const handleConfirmStart = () => {
    if (selectedTemplateId) {
      setShowTipsDialog(false);
      navigate(`/assessment/${selectedTemplateId}`);
    }
  };

  return (
    <MainLayout>
      <div className="h-full w-full overflow-y-auto overflow-x-hidden [scrollbar-gutter:stable]">
        <div className="mx-auto w-full max-w-6xl px-4 py-6">
          <PageEntrance>
            <PageHeader title="心理自测量表" description="通过标准化的心理量表，了解您的心理健康状态" />

            <div className="flex flex-wrap gap-2 mb-8">
              {[
                { label: '全部', value: undefined },
                { label: '抑郁', value: 'depression' },
                { label: '焦虑', value: 'anxiety' },
                { label: '压力', value: 'stress' },
                { label: '睡眠', value: 'sleep' },
                { label: '幸福感', value: 'wellbeing' }
              ].map((cat) => (
                <Button
                  key={cat.label || 'all'}
                  variant={selectedCategory === cat.value ? "default" : "outline"}
                  size="sm"
                  className="min-w-[calc(var(--space-10)+var(--space-6))] rounded-[var(--radius-lg)] font-medium transition-[background-color,border-color,color,box-shadow] motion-duration-normal"
                  onClick={() => setSelectedCategory(cat.value)}
                >
                  {cat.label}
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 mb-8">
              {[
                { label: '全部轨道', value: undefined },
                { label: '快速筛查', value: 'quick' },
                { label: '标准评估', value: 'standard' },
              ].map((track) => (
                <Button
                  key={track.label}
                  variant={selectedTrack === track.value ? "default" : "outline"}
                  size="sm"
                  className="min-w-[calc(var(--space-10)*2+var(--space-2))] rounded-[var(--radius-lg)] font-medium transition-[background-color,border-color,color,box-shadow] motion-duration-normal"
                  onClick={() => setSelectedTrack(track.value)}
                >
                  {track.label}
                </Button>
              ))}
            </div>

            <div>
              <AnimatePresence mode="wait">
                {isLoading ? (
                  <motion.div key="assessment-initial-loading" {...FRAMER_MOTION.entrance.fade}>
                    <LoadingState text="正在加载量表..." className="min-h-[calc(var(--space-10)*6)]" size="md" />
                  </motion.div>
                ) : error ? (
                  <motion.div key="assessment-error" {...FRAMER_MOTION.entrance.fade}>
                    <EmptyState
                      icon={AlertCircle}
                      title="加载失败"
                      description={error.message || "无法连接到服务器，请检查网络连接"}
                      action={<Button onClick={() => refetch()}>重试</Button>}
                    />
                  </motion.div>
                ) : shouldShowFilterLoading ? (
                  <motion.div
                    key={`assessment-loading-${filterKey}`}
                    {...FRAMER_MOTION.entrance.fade}
                  >
                    <LoadingState text="正在切换量表..." className="min-h-[calc(var(--space-10)*6)]" size="md" />
                  </motion.div>
                ) : visibleTemplates.length === 0 ? (
                  <motion.div key={`assessment-empty-${filterKey}`} {...FRAMER_MOTION.entrance.fade}>
                    <EmptyState icon={ClipboardList} title="暂无量表" description="该分类下暂时没有可用的心理量表" />
                  </motion.div>
                ) : (
                  <RevealList
                    key={`assessment-list-${filterKey}`}
                    className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,calc(var(--space-10)*8)),1fr))] gap-6 pb-12"
                    isFetching={false}
                  >
                    {visibleTemplates.map((template) => (
                      <RevealListItem key={template.id}>
                        <AssessmentCard
                          id={template.id}
                          title={template.name}
                          description={template.description ?? ''}
                          category={template.category ?? ''}
                          categoryIcon={getCategoryIcon(template.category ?? '')}
                          questionCount={template.total_questions}
                          duration="约 2-3 分钟"
                          onStart={handleStartAssessment}
                        />
                      </RevealListItem>
                    ))}
                  </RevealList>
                )}
              </AnimatePresence>
            </div>
          </PageEntrance>
        </div>
      </div>

      <Dialog open={showTipsDialog} onOpenChange={setShowTipsDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-primary" />
              测评提示
            </DialogTitle>
            <DialogDescription>
              开始测评前，请仔细阅读以下注意事项
            </DialogDescription>
          </DialogHeader>
          <div className="text-left">
            <ul className="space-y-2.5 text-token-body-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>请在安静、放松的环境下完成测评</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>根据最近两周的真实感受作答，没有对错之分</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>选择答案后将自动进入下一题，可随时返回修改</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>测评结果仅供参考，不能替代专业诊断</span>
              </li>
            </ul>
          </div>
          <DialogFooter className="sm:justify-end">
            <Button variant="outline" onClick={() => setShowTipsDialog(false)}>取消</Button>
            <Button variant="cta" onClick={handleConfirmStart}>开始答题</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}


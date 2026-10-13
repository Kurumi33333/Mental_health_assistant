import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertCircle } from 'lucide-react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { api } from '@/services/api';
import { PageHeader, EmptyState, PageEntrance, RevealList, RevealListItem, PageScroll, StateSwap, WarmAlertIcon, WarmNoteIcon } from '@/components/common';
import { AssessmentCard } from '@/components/assessment';
import { Skeleton } from '@/components/ui/Skeleton';
import { getCategoryIcon } from '@/lib/assessment-constants';

/** 量表卡片首屏骨架的占位数量，与真实列表保持同一栅格 */
const ASSESSMENT_SKELETON_KEYS = ['a', 'b', 'c', 'd', 'e', 'f'] as const;
/** 与真实列表共用的栅格类名，改这里请同步下方 RevealList */
const ASSESSMENT_GRID_CLASS_NAME =
  'grid grid-cols-[repeat(auto-fill,minmax(min(100%,calc(var(--space-10)*8)),1fr))] gap-6 pb-12';

/**
 * 量表卡片骨架栅格。
 *
 * 首屏加载与「切换分类 / 轨道」共用：两处的卡片结构完全同构，用骨架代替居中转圈
 * 可以让「转圈 → 内容」的跳变变成「骨架 → 内容」，视觉上更连贯。
 *
 * ⚠️ 切换筛选时**必须整块替换**而不是半透明降级：查询用了 `keepPreviousData`，
 * 旧分类数据经新分类二次过滤会变成空列表，降级会把「该分类暂无量表」闪给用户。
 */
function AssessmentGridSkeleton({ label }: { label: string }) {
  return (
    <div className={ASSESSMENT_GRID_CLASS_NAME} role="status" aria-label={label}>
      {ASSESSMENT_SKELETON_KEYS.map((key) => (
        <div
          key={key}
          className="rounded-[var(--radius-lg)] border border-border/60 bg-card/40 p-6"
        >
          <Skeleton height="var(--space-6)" width="45%" radius="sm" />
          <div className="mt-4">
            <Skeleton lines={3} />
          </div>
          <div className="mt-6">
            <Skeleton
              height="var(--interaction-button-height-sm)"
              width="42%"
              radius="pill"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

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

  // StateSwap 的状态标识：同一状态必须得到同一个值（含 filterKey），否则每次 render 都会重播退场动画。
  const listStateKey = isLoading
    ? 'assessment-initial-loading'
    : error
      ? 'assessment-error'
      : shouldShowFilterLoading
        ? `assessment-loading-${filterKey}`
        : visibleTemplates.length === 0
          ? `assessment-empty-${filterKey}`
          : `assessment-list-${filterKey}`;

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
      <PageScroll>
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
              {/* 五种状态同位置整块替换：首屏加载 / 加载失败 / 筛选切换 / 空结果 / 列表。
                  统一走 StateSwap（= AnimatePresence mode="wait" + entrance.fade），
                  退场和入场都由它负责，分支内部不再各自手写 motion.div。 */}
              <StateSwap stateKey={listStateKey}>
                {isLoading ? (
                  <AssessmentGridSkeleton label="正在加载量表…" />
                ) : error ? (
                  <EmptyState
                    icon={WarmAlertIcon}
                    title="加载失败"
                    description={error.message || "无法连接到服务器，请检查网络连接"}
                    action={<Button onClick={() => refetch()}>重试</Button>}
                  />
                ) : shouldShowFilterLoading ? (
                  // 刻意整块替换而不是半透明降级：查询用了 keepPreviousData，筛选切换期间
                  // rawTemplates 还是旧分类的数据，再经 visibleTemplates 按新分类二次过滤会
                  // 变成空列表 —— 降级会把「该分类暂无量表」闪给用户看。
                  // 用骨架而非居中转圈：卡片结构同构，骨架能与随后的内容无缝衔接。
                  <AssessmentGridSkeleton label="正在切换量表…" />
                ) : visibleTemplates.length === 0 ? (
                  <EmptyState icon={WarmNoteIcon} title="暂无量表" description="该分类下暂时没有可用的心理量表" />
                ) : (
                  // isFetching 固定 false 是有意的：筛选切换走的是上面「整块换骨架」这条路，
                  // 列表本身不需要再做半透明降级；列表的重播由 StateSwap 换 key 触发重挂载完成。
                  <RevealList className={ASSESSMENT_GRID_CLASS_NAME} isFetching={false}>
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
              </StateSwap>
            </div>
          </PageEntrance>
        </div>
      </PageScroll>

      <Dialog open={showTipsDialog} onOpenChange={setShowTipsDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-[color:var(--text-brand)]" />
              测评提示
            </DialogTitle>
            <DialogDescription>
              开始测评前，请仔细阅读以下注意事项
            </DialogDescription>
          </DialogHeader>
          <div className="text-left">
            <ul className="space-y-2.5 text-token-body-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="text-[color:var(--text-brand)] mt-0.5">•</span>
                <span>请在安静、放松的环境下完成测评</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[color:var(--text-brand)] mt-0.5">•</span>
                <span>根据最近两周的真实感受作答，没有对错之分</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[color:var(--text-brand)] mt-0.5">•</span>
                <span>选择答案后将自动进入下一题，可随时返回修改</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[color:var(--text-brand)] mt-0.5">•</span>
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


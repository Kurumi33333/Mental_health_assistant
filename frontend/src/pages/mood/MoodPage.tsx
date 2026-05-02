import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronLeft, ChevronUp, Info } from 'lucide-react';

import MainLayout from '@/components/layout/MainLayout';
import { EmptyState, ErrorFallback, PageEntrance, EntrancePart, PageHeader, QuestionFlowCard, RevealList, RevealListItem } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { AppTooltip } from '@/components/ui/tooltip';
import { useStepQuestionFlow } from '@/hooks';
import { api } from '@/services/api';
import type { MoodCheckinCreate, MoodCheckin } from '@/types/mood';

const MOOD_STEPS = [
  {
    id: 'mood',
    title: '此刻的心情更像哪一种？',
    description: '先选最接近你的感受。',
    options: [
      { value: 1, emoji: '😞', label: '低落' },
      { value: 2, emoji: '😕', label: '沉闷' },
      { value: 3, emoji: '😌', label: '平稳' },
      { value: 4, emoji: '🙂', label: '轻松' },
      { value: 5, emoji: '😄', label: '愉快' },
    ],
  },
  {
    id: 'energy',
    title: '今天的精力怎么样？',
    description: '不必想太久，凭直觉就好。',
    options: [
      { value: 1, emoji: '🪫', label: '很累' },
      { value: 2, emoji: '🥱', label: '偏累' },
      { value: 3, emoji: '🌤️', label: '一般' },
      { value: 4, emoji: '⚡', label: '不错' },
      { value: 5, emoji: '🌟', label: '充沛' },
    ],
  },
  {
    id: 'stress',
    title: '今天的压力感受如何？',
    description: '选择最贴近身体和情绪的状态。',
    options: [
      { value: 1, emoji: '🍃', label: '很轻' },
      { value: 2, emoji: '🙂', label: '可控' },
      { value: 3, emoji: '😐', label: '一般' },
      { value: 4, emoji: '😣', label: '偏重' },
      { value: 5, emoji: '😵', label: '很重' },
    ],
  },
  {
    id: 'note',
    title: '要不要给今天留一句话？',
    description: '这一页可以跳过。',
  },
] as const;

type MoodStepId = (typeof MOOD_STEPS)[number]['id'];
type MoodFlowValue = number | string;

const toDateKey = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const scoreLabelMap: Record<number, string> = {
  1: '很低',
  2: '偏低',
  3: '平稳',
  4: '偏高',
  5: '很高',
};

function formatScore(score: number | null | undefined): string {
  if (score == null || !Number.isFinite(score)) return '未填写';
  return `${score} · ${scoreLabelMap[score] ?? ''}`;
}

export default function MoodPage() {
  const queryClient = useQueryClient();
  const [checkinDate] = useState(toDateKey());
  const [submitHint, setSubmitHint] = useState<string>('');
  const [showRecentCheckins, setShowRecentCheckins] = useState(false);

  const stepFlow = useStepQuestionFlow<(typeof MOOD_STEPS)[number], MoodFlowValue, MoodStepId>({
    items: MOOD_STEPS,
    getItemKey: (step) => step.id,
    autoAdvanceDelayMs: 240,
  });

  const trendQuery = useQuery({
    queryKey: ['moodTrend', 30],
    queryFn: () => api.getMoodTrend(30),
  });

  const checkinQuery = useQuery({
    queryKey: ['moodCheckins', 7],
    queryFn: () => api.getMoodCheckins({ limit: 7, offset: 0 }),
  });

  const upsertMutation = useMutation({
    mutationFn: (payload: MoodCheckinCreate) => api.upsertMoodCheckin(payload),
    onSuccess: async (saved: MoodCheckin) => {
      setSubmitHint(`已保存 ${saved.checkin_date} 的情绪打卡`);
      stepFlow.resetFlow();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['moodTrend'] }),
        queryClient.invalidateQueries({ queryKey: ['moodCheckins'] }),
      ]);
    },
  });

  const overview = trendQuery.data?.overview;
  const privacyNotice = trendQuery.data?.privacy_notice ?? '统计结果默认仅展示近 365 天数据。';

  const submitDisabled = upsertMutation.isPending;
  const hasTrendError = Boolean(trendQuery.error && !trendQuery.data);
  const recentCheckins = checkinQuery.data ?? [];
  const currentStep = stepFlow.currentStep;
  const noteValue = typeof stepFlow.answers.get('note') === 'string' ? String(stepFlow.answers.get('note')) : '';
  const answeredRequiredCount = ['mood', 'energy', 'stress'].filter((key) => stepFlow.answers.has(key as MoodStepId)).length;
  const canSubmit = answeredRequiredCount === 3 && !submitDisabled;

  const handleSubmit = async () => {
    const moodScore = Number(stepFlow.answers.get('mood'));
    const energyScore = Number(stepFlow.answers.get('energy'));
    const stressScore = Number(stepFlow.answers.get('stress'));

    if (![moodScore, energyScore, stressScore].every((value) => Number.isFinite(value))) {
      return;
    }

    const payload: MoodCheckinCreate = {
      checkin_date: checkinDate,
      mood_score: moodScore,
      energy_score: energyScore,
      stress_score: stressScore,
      note: noteValue.trim() ? noteValue.trim() : null,
    };
    setSubmitHint('');
    upsertMutation.mutate(payload);
  };

  if (hasTrendError) {
    return (
      <MainLayout>
        <div className="mx-auto w-full max-w-6xl px-4 py-6">
          <PageHeader title="情绪打卡" description="记录今日情绪，并查看趋势与最近打卡" />
          <ErrorFallback error={trendQuery.error as Error} />
        </div>
      </MainLayout>
    );
  }

  const shouldDimRecentCheckins = checkinQuery.isFetching && recentCheckins.length > 0;

  return (
    <MainLayout>
      <div className="h-full w-full overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable]">
        <div className="mx-auto w-full max-w-6xl px-4 py-6">
          <PageEntrance>
          <PageHeader
            title="情绪打卡"
            description="选一个最贴近此刻心情的表情，轻轻记录今天。"
            action={
              <div className="text-token-body-sm text-[color:var(--text-secondary)]">
                累计打卡 {overview?.total_count ?? 0} 天
              </div>
            }
          />

          <div className="mx-auto mt-8 max-w-4xl">
            <EntrancePart delay={100}>
              <div className="space-y-5">
                <div className="space-y-5 rounded-[var(--radius-xl)] border border-border/60 bg-background/30 p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-semibold text-foreground">情绪打卡</h2>
                      <p className="mt-1 text-token-body-sm text-muted-foreground">沿着提示一步步完成记录。</p>
                    </div>
                    <AppTooltip
                      content={
                        <div className="space-y-1">
                          <p>同一天再次提交会自动覆盖旧记录。</p>
                          <p>保存后会刷新趋势图与最近记录。</p>
                          <p>流程会依次询问心情、精力、压力，最后可选备注。</p>
                        </div>
                      }
                      side="left"
                    >
                      <button
                        type="button"
                        aria-label="查看提交说明"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-pill)] border border-border/60 bg-background/45 text-[color:var(--text-secondary)] transition-colors motion-duration-normal motion-ease-out hover:border-primary/35 hover:bg-accent/55 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                      >
                        <Info className="h-4 w-4" />
                      </button>
                    </AppTooltip>
                  </div>

                  {currentStep?.id !== 'note' && currentStep && 'options' in currentStep ? (
                    <QuestionFlowCard
                      title=""
                      stepLabel={`步骤 ${stepFlow.currentStepIndex + 1} / ${MOOD_STEPS.length}`}
                      progress={stepFlow.progress}
                      prompt={currentStep.title}
                      description={currentStep.description}
                      options={currentStep.options.map((option) => ({
                        value: option.value,
                        label: option.label,
                        emoji: option.emoji,
                      }))}
                      currentValue={typeof stepFlow.currentAnswer === 'number' ? stepFlow.currentAnswer : undefined}
                      onSelect={(value) => stepFlow.handleAnswerSelect(currentStep.id, value)}
                      onPrevious={stepFlow.handlePrevious}
                      previousDisabled={stepFlow.currentStepIndex === 0 || submitDisabled}
                      footerHint={submitHint || undefined}
                    />
                  ) : currentStep ? (
                    <div className="space-y-4 rounded-[var(--radius-xl)] border border-border/55 bg-background/28 p-4">
                      <div className="space-y-2">
                        <p className="text-xl font-semibold text-foreground/95">{currentStep.title}</p>
                        <p className="text-token-body-sm text-[color:var(--text-secondary)]">{currentStep.description}</p>
                      </div>
                      <Textarea
                        value={noteValue}
                        onChange={(e) => stepFlow.handleAnswerSelect('note', e.target.value, { autoAdvance: false })}
                        placeholder="例如：今天有点累，但也完成了重要的事。"
                        maxLength={1000}
                        className="min-h-[180px]"
                      />
                    </div>
                  ) : null}

                  {currentStep?.id === 'note' && (
                    <div className="flex flex-col gap-3 border-t border-border/50 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={stepFlow.handlePrevious}
                        disabled={stepFlow.currentStepIndex === 0 || submitDisabled}
                      >
                        <ChevronLeft className="mr-2 h-4 w-4" />
                        上一步
                      </Button>
                      {currentStep?.id === 'note' && (
                        <Button type="button" variant="ghost" onClick={handleSubmit} disabled={!canSubmit}>
                          跳过备注
                        </Button>
                      )}
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <p className="text-token-meta text-[color:var(--text-secondary)]">
                        {submitHint || privacyNotice}
                      </p>
                      {currentStep?.id === 'note' ? (
                        <Button type="button" onClick={handleSubmit} disabled={!canSubmit} className="sm:min-w-[140px]">
                          {submitDisabled ? '保存中...' : '提交打卡'}
                        </Button>
                      ) : (
                        <div className="text-token-meta text-[color:var(--text-secondary)]">
                          选择后会自动进入下一步
                        </div>
                      )}
                    </div>
                    </div>
                  )}

                  {noteValue && currentStep?.id !== 'note' && (
                    <div className="rounded-[var(--radius-lg)] border border-border/50 bg-background/25 px-4 py-3 text-token-body-sm text-[color:var(--text-secondary)]">
                      已填写备注，将在最后一步一起提交。
                    </div>
                  )}

                  {stepFlow.currentStepIndex === MOOD_STEPS.length - 1 && noteValue && (
                    <div className="rounded-[var(--radius-lg)] border border-border/50 bg-background/35 p-4">
                      <p className="text-token-meta text-[color:var(--text-secondary)]">备注预览</p>
                      <p className="mt-2 text-token-body-sm leading-relaxed text-foreground/85">{noteValue}</p>
                    </div>
                  )}

                  {upsertMutation.error && (
                    <div className="rounded-[var(--radius-lg)] border border-destructive/30 bg-destructive/8 px-3 py-2 text-token-body-sm text-destructive">
                      {upsertMutation.error.message || '提交情绪打卡失败'}
                    </div>
                  )}
                </div>

                <div className="rounded-[var(--radius-xl)] border border-border/60 bg-background/30 p-5">
                  <button
                    type="button"
                    onClick={() => setShowRecentCheckins((value) => !value)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                    aria-expanded={showRecentCheckins}
                  >
                    <div>
                      <h3 className="text-lg font-semibold text-foreground">最近打卡记录</h3>
                      <p className="mt-1 text-token-body-sm text-[color:var(--text-secondary)]">默认折叠，可查看最近 7 条记录</p>
                    </div>
                    <span className="inline-flex items-center gap-2 text-token-body-sm text-[color:var(--text-secondary)]">
                      {showRecentCheckins ? '收起' : '展开'}
                      {showRecentCheckins ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </span>
                  </button>

                  {showRecentCheckins && (
                    <div className="mt-4 space-y-4 border-t border-border/50 pt-4">
                      {checkinQuery.isLoading ? (
                        <EmptyState title="正在加载记录" description="请稍候" />
                      ) : recentCheckins.length === 0 ? (
                        <EmptyState
                          title="还没有打卡记录"
                          description="完成一次提交后，这里会显示最近几条打卡内容。"
                        />
                      ) : (
                        <RevealList className="space-y-3" isFetching={shouldDimRecentCheckins}>
                          {recentCheckins.map((item) => (
                            <RevealListItem key={item.id}>
                              <div className="rounded-[var(--radius-lg)] border border-border/60 bg-background/35 p-4">
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <p className="font-medium text-foreground/90">{item.checkin_date}</p>
                                    <p className="mt-1 text-token-meta text-muted-foreground">
                                      心情 {formatScore(item.mood_score)} · 精力 {formatScore(item.energy_score)} · 压力 {formatScore(item.stress_score)}
                                    </p>
                                  </div>
                                  <span className="rounded-full border border-border/55 bg-primary/10 px-3 py-1 text-token-meta text-primary">
                                    #{item.id}
                                  </span>
                                </div>
                                {item.note && (
                                  <p className="mt-3 line-clamp-3 text-token-body-sm leading-relaxed text-muted-foreground">
                                    {item.note}
                                  </p>
                                )}
                              </div>
                            </RevealListItem>
                          ))}
                        </RevealList>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </EntrancePart>
          </div>
          </PageEntrance>
        </div>
      </div>
    </MainLayout>
  );
}

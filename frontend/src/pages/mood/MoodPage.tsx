import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, ChevronLeft, ClipboardList, HeartPulse, Info, TrendingUp } from 'lucide-react';

import MainLayout from '@/components/layout/MainLayout';
import { EmptyState, ErrorFallback, GlassCard, PageEntrance, EntrancePart, PageHeader, QuestionFlowCard, StatCard } from '@/components/common';
import { EmotionHeatmap, TrendLineChart } from '@/components/analytics';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AppTooltip } from '@/components/ui/tooltip';
import { useStepQuestionFlow } from '@/hooks';
import { api } from '@/services/api';
import type { MoodCheckinCreate, MoodCheckin, MoodTrendDataPoint as MoodTrendPoint } from '@/types/mood';
import type { TrendDataPoint as AnalyticsTrendPoint } from '@/types/analytics';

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

function mapTrendData(data: MoodTrendPoint[]): AnalyticsTrendPoint[] {
  return data.map((item) => ({
    date: item.date,
    score: item.score,
    level: item.level,
    template_name: item.template_name,
    category: item.category,
    energy_score: item.energy_score,
    stress_score: item.stress_score,
  }));
}

export default function MoodPage() {
  const queryClient = useQueryClient();
  const [checkinDate, setCheckinDate] = useState(toDateKey());
  const [submitHint, setSubmitHint] = useState<string>('');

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

  const trendData = useMemo(
    () => mapTrendData(trendQuery.data?.trend_data ?? []),
    [trendQuery.data]
  );

  const overview = trendQuery.data?.overview;
  const retentionDays = trendQuery.data?.retention_days ?? 365;
  const privacyNotice = trendQuery.data?.privacy_notice ?? `统计结果默认仅展示近 ${retentionDays} 天数据。`;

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
        <div className="container mx-auto px-4 py-6">
          <PageHeader title="情绪打卡" description="记录今日情绪，并查看趋势与最近打卡" />
          <ErrorFallback error={trendQuery.error as Error} />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="container mx-auto h-full overflow-x-hidden overflow-y-scroll px-4 py-6">
        <PageEntrance>
          <PageHeader
            title="情绪打卡"
            description="选一个最贴近此刻心情的表情，轻轻记录今天。"
            action={
              <div className="rounded-[var(--radius-pill)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-1.5 text-token-meta text-[color:var(--text-secondary)]">
                最近 {retentionDays} 天
              </div>
            }
          />

          <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,0.95fr)]">
            <EntrancePart delay={100}>
              <GlassCard
                title={
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-lg font-semibold tracking-tight">今天的状态</div>
                      <p className="mt-1 text-token-body-sm font-normal leading-relaxed text-[color:var(--text-secondary)]">
                        先记录感受，其他内容都可以稍后补充。
                      </p>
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
                }
                hover={false}
                contentClassName="space-y-6"
              >
                <div className="space-y-5 rounded-[var(--radius-xl)] border border-border/60 bg-background/30 p-5">
                  <div className="flex justify-end">
                    <div className="space-y-2">
                      <label className="text-token-meta font-medium text-[color:var(--text-secondary)]">日期</label>
                      <Input type="date" value={checkinDate} onChange={(e) => setCheckinDate(e.target.value)} className="sm:w-[180px]" />
                    </div>
                  </div>

                  {currentStep?.id !== 'note' && currentStep && 'options' in currentStep ? (
                    <QuestionFlowCard
                      title="情绪打卡"
                      subtitle="沿着提示一步步完成记录。"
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
                      answeredCountLabel={`已完成 ${answeredRequiredCount} / 3`}
                      onSelect={(value) => stepFlow.handleAnswerSelect(currentStep.id, value)}
                      onPrevious={stepFlow.handlePrevious}
                      previousDisabled={stepFlow.currentStepIndex === 0 || submitDisabled}
                      footerHint={submitHint || '选择后会自动进入下一步'}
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

                  <div className="grid grid-cols-1 gap-3 rounded-[var(--radius-xl)] border border-border/55 bg-background/28 p-4 sm:grid-cols-3">
                    {MOOD_STEPS.filter((step) => step.id !== 'note').map((step) => {
                      const answeredValue = stepFlow.answers.get(step.id);
                      const answeredOption = 'options' in step
                        ? step.options.find((option) => option.value === answeredValue)
                        : null;
                      return (
                        <div key={step.id} className="rounded-[var(--radius-lg)] border border-border/50 bg-background/35 p-3">
                          <p className="text-token-meta text-[color:var(--text-secondary)]">{step.title}</p>
                          <p className="mt-2 text-token-body-sm font-medium text-foreground/90">
                            {answeredOption ? `${answeredOption.emoji} ${answeredOption.label}` : '待选择'}
                          </p>
                        </div>
                      );
                    })}
                  </div>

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

                  {stepFlow.currentStepIndex < MOOD_STEPS.length - 1 && answeredRequiredCount === 3 && (
                    <div className="rounded-[var(--radius-lg)] border border-border/50 bg-background/25 px-4 py-3 text-token-body-sm text-[color:var(--text-secondary)]">
                      三项已完成，下一步可以补一句备注，也可以直接跳过提交。
                    </div>
                  )}

                  {stepFlow.currentStepIndex === MOOD_STEPS.length - 1 && !noteValue && (
                    <div className="rounded-[var(--radius-lg)] border border-border/50 bg-background/25 px-4 py-3 text-token-body-sm text-[color:var(--text-secondary)]">
                      备注是可选的，不写也可以直接提交。
                    </div>
                  )}

                  {currentStep?.id === 'note' && (
                    <div className="rounded-[var(--radius-lg)] border border-border/50 bg-background/25 px-4 py-3 text-token-body-sm text-[color:var(--text-secondary)]">
                      今天的心情、精力和压力已经记录完成。
                    </div>
                  )}

                  {currentStep?.id !== 'note' && currentStep && 'options' in currentStep && (
                    <div className="rounded-[var(--radius-lg)] border border-border/50 bg-background/25 px-4 py-3 text-token-body-sm text-[color:var(--text-secondary)]">
                      当前问题回答后会自动切换到下一步。
                    </div>
                  )}

                  {upsertMutation.error && (
                    <div className="rounded-[var(--radius-lg)] border border-destructive/30 bg-destructive/8 px-3 py-2 text-token-body-sm text-destructive">
                      {upsertMutation.error.message || '提交情绪打卡失败'}
                    </div>
                  )}
                </div>
              </GlassCard>
            </EntrancePart>

            <EntrancePart delay={200}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1">
                <StatCard
                  index={0}
                  icon={ClipboardList}
                  title="累计打卡"
                  description="当前数据窗口内的记录数"
                  value={overview?.total_count ?? 0}
                  subtitle="越稳定，趋势越清晰"
                />
                <StatCard
                  index={1}
                  icon={TrendingUp}
                  title="平均心情"
                  description="窗口期内的平均得分"
                  value={(overview?.average_score ?? 0).toFixed(1)}
                  subtitle="分数越高，状态越好"
                />
                <StatCard
                  index={2}
                  icon={CalendarDays}
                  title="最近一次"
                  description="最后一次打卡的信息"
                  value={overview?.latest_score ?? '—'}
                  subtitle={overview?.latest_date ? `${overview.latest_date}` : '暂无记录'}
                />
                <StatCard
                  index={3}
                  icon={HeartPulse}
                  title="每周频率"
                  description="平均每周提交次数"
                  value={(overview?.frequency_per_week ?? 0).toFixed(1)}
                  subtitle="保持规律更容易观察变化"
                />
              </div>
            </EntrancePart>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,0.95fr)]">
            <EntrancePart delay={300}>
              <GlassCard
                title="趋势图"
                description="查看最近 30 天的情绪变化节奏"
                hover={false}
                contentClassName="space-y-4"
              >
                {trendQuery.isLoading ? (
                  <div className="py-8">
                    <EmptyState title="正在加载趋势数据" description="请稍候" />
                  </div>
                ) : trendData.length === 0 ? (
                  <EmptyState
                    title="暂无趋势数据"
                    description="先完成一次打卡，系统就会开始绘制趋势图。"
                  />
                ) : (
                  <>
                    <TrendLineChart data={trendData} />
                    <EmotionHeatmap data={trendData} days={30} />
                  </>
                )}
              </GlassCard>
            </EntrancePart>

            <EntrancePart delay={400}>
              <GlassCard
                title="最近打卡"
                description="查看最近保存的情绪记录"
                hover={false}
                contentClassName="space-y-4"
              >
                {checkinQuery.isLoading ? (
                  <EmptyState title="正在加载记录" description="请稍候" />
                ) : recentCheckins.length === 0 ? (
                  <EmptyState
                    title="还没有打卡记录"
                    description="完成一次提交后，这里会显示最近几条打卡内容。"
                  />
                ) : (
                  <div className="space-y-3">
                    {recentCheckins.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-[var(--radius-lg)] border border-border/60 bg-background/35 p-4"
                      >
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
                    ))}
                  </div>
                )}
              </GlassCard>
            </EntrancePart>
          </div>
        </PageEntrance>
      </div>
    </MainLayout>
  );
}

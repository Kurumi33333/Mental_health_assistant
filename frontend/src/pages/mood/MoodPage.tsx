import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ChevronDown, ChevronLeft, Info, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import MainLayout from '@/components/layout/MainLayout';
import { EmptyState, EntrancePart, ErrorFallback, GlassCard, LoadingState, PageEntrance, PageHeader, PageScroll, StateSwap } from '@/components/common';
import { QuestionFlowCard } from '@/components/common';
import { Button } from '@/components/ui/button';
import { StatefulButton } from '@/components/ui/stateful-button';
import { Card, CardContent } from '@/components/ui/card';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { Textarea } from '@/components/ui/textarea';
import { AppTooltip } from '@/components/ui/tooltip';
import { Timeline } from '@/components/ui/timeline';
import { useMotionPreferences, useStepQuestionFlow } from '@/hooks';
import { celebrateCheckin } from '@/lib/celebrate';
import { cn } from '@/lib/utils';
import { FRAMER_MOTION } from '@/lib/motion-config';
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

const moodEmojiMap: Record<number, string> = {
  1: '😞',
  2: '😕',
  3: '😌',
  4: '🙂',
  5: '😄',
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
  const [isRestartConfirmOpen, setIsRestartConfirmOpen] = useState(false);
  const [isRecheckMode, setIsRecheckMode] = useState(false);

  // 最近打卡时间轴的进度线需要 PageScroll 的内部滚动容器（window 不滚动）。
  const scrollRef = useRef<HTMLDivElement>(null);

  const { allowStaggerMotion } = useMotionPreferences();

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
      // 「重新打卡」是覆盖当天的记录，属于修正动作，不撒彩带
      // —— 一天庆祝两次会让这个反馈迅速贬值。
      if (!isRecheckMode) {
        celebrateCheckin();
      }
      stepFlow.resetFlow();
      setIsRecheckMode(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['moodTrend'] }),
        queryClient.invalidateQueries({ queryKey: ['moodCheckins'] }),
      ]);
    },
  });

  const overview = trendQuery.data?.overview;
  const privacyNotice = trendQuery.data?.privacy_notice ?? '统计结果默认仅展示近 365 天数据。';

  const submitDisabled = upsertMutation.isPending;
  const recentCheckins = checkinQuery.data ?? [];
  const isPageLoading = (trendQuery.isLoading && !trendQuery.data) || (checkinQuery.isLoading && !checkinQuery.data);
  const pageError = (!trendQuery.data ? (trendQuery.error as Error | null) : null) ?? (!checkinQuery.data ? (checkinQuery.error as Error | null) : null);
  const todayCheckin = recentCheckins.find((item) => item.checkin_date === checkinDate) ?? null;
  const hasCheckedInToday = Boolean(todayCheckin);
  const showCheckinCompleteState = hasCheckedInToday && !isRecheckMode;
  const currentStreakDays = overview?.current_streak_days ?? 0;
  const completionEmoji = todayCheckin ? (moodEmojiMap[todayCheckin.mood_score] ?? '🙂') : '🙂';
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

  const handleRequestRecheck = () => {
    setIsRestartConfirmOpen(true);
  };

  const handleConfirmRecheck = () => {
    setIsRestartConfirmOpen(false);
    setIsRecheckMode(true);
    setSubmitHint('');
    stepFlow.resetFlow();
  };

  const handleCancelRecheck = () => {
    setIsRestartConfirmOpen(false);
  };

  if (isPageLoading) {
    return (
      <MainLayout>
        <PageScroll>
          <div className="mx-auto w-full max-w-3xl px-4 py-6">
            <LoadingState text="正在加载今日打卡状态…" />
          </div>
        </PageScroll>
      </MainLayout>
    );
  }

  if (pageError) {
    return (
      <MainLayout>
        <PageScroll>
          <div className="mx-auto w-full max-w-3xl px-4 py-6">
            <ErrorFallback error={pageError} />
          </div>
        </PageScroll>
      </MainLayout>
    );
  }

  const shouldDimRecentCheckins = checkinQuery.isFetching && recentCheckins.length > 0;

  return (
    <MainLayout>
      <PageScroll scrollRef={scrollRef}>
        <div className="mx-auto w-full max-w-3xl px-4 py-6">

          <PageEntrance>
            <EntrancePart delay={0}>
              <PageHeader
                title="情绪打卡"
                description="轻轻记录此刻的心情，慢慢看见自己的轨迹。"
                action={
                  showCheckinCompleteState && overview ? (
                    <span className="text-token-body-sm text-muted-foreground">
                      已连续 {currentStreakDays} 天
                    </span>
                  ) : undefined
                }
              />
            </EntrancePart>

            <EntrancePart delay={0}>
              <div>
                <AnimatePresence mode="wait" initial={false}>
              {showCheckinCompleteState ? (
                <motion.div
                  key="checkin-complete"
                  {...FRAMER_MOTION.entrance.fadeUp}
                >
                  <GlassCard
                    hover={false}
                    className="overflow-hidden"
                    contentClassName="p-6"
                  >
                    <motion.div
                      className="flex flex-col gap-5"
                      variants={{
                        hidden: { opacity: 0 },
                        visible: {
                          opacity: 1,
                          transition: {
                            when: 'beforeChildren',
                            staggerChildren: 0.12,
                            delayChildren: 0.06,
                          },
                        },
                      }}
                      initial="hidden"
                      animate="visible"
                    >
                      <motion.div
                        className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"
                        variants={{
                          hidden: { opacity: 0, y: 8 },
                          visible: { opacity: 1, y: 0, transition: { duration: FRAMER_MOTION.duration.slow, ease: FRAMER_MOTION.easing.gentle } },
                        }}
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                          <motion.div
                            className="relative mx-auto shrink-0 sm:mx-0"
                            animate={allowStaggerMotion ? { scale: [1, 1.08, 1] } : {}}
                            transition={allowStaggerMotion ? { duration: 0.6, ease: 'easeOut', times: [0, 0.6, 1] } : {}}
                          >
                            <div className="flex h-20 w-20 items-center justify-center rounded-[var(--radius-xl)] border border-primary/20 bg-primary/10 text-token-icon-lg shadow-card">
                              <span aria-hidden="true">{completionEmoji}</span>
                            </div>
                            <span className="absolute -top-2 -right-2 inline-flex h-8 w-8 items-center justify-center rounded-full border border-primary/25 bg-background/95 shadow-sm backdrop-blur-sm">
                              <Check className="h-4 w-4 text-[color:var(--text-brand)]" />
                            </span>
                          </motion.div>

                          <div className="space-y-3 text-center sm:text-left">
                            <span className="inline-flex items-center justify-center rounded-[var(--radius-pill)] border border-primary/20 bg-primary/10 px-3 py-1 text-token-body-sm font-medium text-[color:var(--text-secondary)] sm:justify-start">
                              今日已打卡
                            </span>
                            <div className="space-y-1.5">
                              <h2 className="text-token-title-section font-semibold text-foreground">今天的情绪已经记录完成</h2>
                              <p className="text-token-body-sm leading-relaxed text-muted-foreground">
                                已连续打卡 {currentStreakDays} 天，继续保持这个温柔稳定的节奏。
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="rounded-[var(--radius-xl)] border border-primary/15 bg-primary/8 px-4 py-3 text-center sm:min-w-[140px] sm:text-right">
                          <p className="text-token-meta text-muted-foreground">连续打卡</p>
                          <p className="mt-1 text-token-display-metric font-semibold text-[color:var(--text-secondary)]">
                            <AnimatedNumber value={currentStreakDays} />
                          </p>
                          <p className="text-token-meta text-muted-foreground">天</p>
                        </div>
                      </motion.div>

                      <motion.div
                        className="flex flex-col gap-3 border-t border-border/50 pt-4 sm:flex-row sm:items-center sm:justify-between"
                        variants={{
                          hidden: { opacity: 0, y: 8 },
                          visible: { opacity: 1, y: 0, transition: { duration: FRAMER_MOTION.duration.slow, ease: FRAMER_MOTION.easing.gentle } },
                        }}
                      >
                        <span className="text-token-body-sm leading-relaxed text-muted-foreground">
                          {submitHint || '如需更新今天的记录，可重新打卡覆盖。'}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleRequestRecheck}
                          disabled={submitDisabled}
                          className="w-full sm:w-auto"
                        >
                          <RotateCcw className="mr-2 h-4 w-4" />
                          重新打卡
                        </Button>
                      </motion.div>
                    </motion.div>
                  </GlassCard>
                </motion.div>
              ) : (
                <motion.div
                  key="checkin-form"
                  {...FRAMER_MOTION.entrance.fadeUp}
                >
                  {/* 评分步骤 */}
                  {currentStep && 'options' in currentStep ? (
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
                  ) : null}

                  {/* 备注步骤 */}
                  {currentStep && currentStep.id === 'note' ? (
                    <Card className="mb-8 border-border">
                      <CardContent className="pt-6 pb-6 space-y-4">
                        <div className="space-y-1.5">
                          <p className="text-token-title-card font-semibold text-foreground">{currentStep.title}</p>
                          <p className="text-token-body-sm text-muted-foreground">{currentStep.description}</p>
                        </div>
                        <Textarea
                          value={noteValue}
                          onChange={(e) => stepFlow.handleAnswerSelect('note', e.target.value, { autoAdvance: false })}
                          placeholder="例如：今天完成了拖延很久的事情，虽然累但很踏实。"
                          maxLength={1000}
                          className="min-h-[150px]"
                        />
                        <p className="text-right text-token-meta text-muted-foreground">
                          {noteValue.length} / 1000
                        </p>

                        <div className="flex flex-col gap-3 border-t border-border/50 pt-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-center gap-3">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={stepFlow.handlePrevious}
                              disabled={submitDisabled}
                            >
                              <ChevronLeft className="mr-1 h-4 w-4" />
                              上一步
                            </Button>
                            <Button type="button" variant="ghost" size="sm" onClick={handleSubmit} disabled={!canSubmit}>
                              跳过备注
                            </Button>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-token-meta text-muted-foreground">
                              {submitHint || privacyNotice}
                            </span>
                            <StatefulButton
                              type="button"
                              variant="cta"
                              onClick={handleSubmit}
                              disabled={!canSubmit}
                              status={submitDisabled ? 'loading' : 'idle'}
                              loadingText="保存中…"
                            >
                              提交打卡
                            </StatefulButton>
                          </div>
                        </div>

                        {upsertMutation.error && (
                          <div className="rounded-[var(--radius-lg)] border border-destructive/30 bg-destructive/8 px-3 py-2 text-token-body-sm text-destructive">
                            {upsertMutation.error.message || '提交情绪打卡失败'}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ) : null}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 备注已填写提示 */}
          {noteValue && currentStep && currentStep.id !== 'note' && (
            <p className="mt-4 text-center text-token-meta text-muted-foreground">
              备注已填写，将在最后一步一起提交。
            </p>
          )}
            </EntrancePart>

            <EntrancePart delay={0}>
              {/* 最近打卡记录 */}
              <section className="mt-10">
            <button
              type="button"
              onClick={() => setShowRecentCheckins((v) => !v)}
              className="flex w-full items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-border/50 bg-card/40 px-5 py-4 text-left transition-[border-color,background-color,transform,box-shadow] motion-duration-normal motion-ease-out hover:-translate-y-0.5 hover:border-primary/25 hover:bg-card/70 hover:shadow-card-hover active:translate-y-0 active:scale-[0.995]"
              aria-expanded={showRecentCheckins}
            >
              <div>
                <h3 className="text-token-body font-semibold text-foreground">最近打卡</h3>
                <p className="mt-0.5 text-token-meta text-muted-foreground">
                  {recentCheckins.length > 0 ? (
                    <>
                      共 <AnimatedNumber value={recentCheckins.length} /> 条记录
                    </>
                  ) : (
                    '暂无记录'
                  )}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-token-body-sm text-muted-foreground">
                {showRecentCheckins ? '收起' : '展开'}
                {/* 展开/收起指示：原本是 ChevronUp / ChevronDown 两个图标硬换，
                    现在固定一个 ChevronDown 靠 CSS 旋转 —— 图标本身会「转过去」，
                    而不是瞬间换成另一个字形。纯 CSS，不引入 framer。 */}
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    'h-4 w-4 transition-transform motion-duration-normal motion-ease-out motion-reduce:transition-none',
                    showRecentCheckins && 'rotate-180',
                  )}
                />
              </span>
            </button>

            <AnimatePresence>
              {showRecentCheckins && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 space-y-3">
                    {/* 最近打卡的「加载 / 空 / 列表」三态同位置切换，走 StateSwap 而不是硬切。
                        刷新期间的半透明降级（shouldDimRecentCheckins）仍留在列表分支内部，
                        两者互不冲突：StateSwap 管「换态」，降级管「同态刷新」。 */}
                    <StateSwap stateKey={checkinQuery.isLoading ? 'mood-checkins-loading' : recentCheckins.length === 0 ? 'mood-checkins-empty' : 'mood-checkins-list'}>
                    {checkinQuery.isLoading ? (
                      <EmptyState title="正在加载记录" description="请稍候" />
                    ) : recentCheckins.length === 0 ? (
                      <EmptyState
                        title="还没有打卡记录"
                        description="完成一次提交后，这里会显示最近几条打卡内容。"
                      />
                    ) : (
                      // 刷新时整条时间轴一起降透明度（原 RevealList 的 isFetching 降级）。
                      <div
                        className={cn(
                          'transition-opacity motion-duration-normal motion-ease-out',
                          shouldDimRecentCheckins ? 'pointer-events-none opacity-50' : 'opacity-100',
                        )}
                      >
                        <Timeline
                          scrollContainerRef={scrollRef}
                          entries={recentCheckins.map((item) => ({
                            id: item.id,
                            content: (
                              <div className="rounded-[var(--radius-lg)] border border-border/40 bg-card/40 p-4 transition-[border-color,transform,box-shadow] motion-duration-normal motion-ease-out hover:-translate-y-0.5 hover:border-primary/20 hover:shadow-card-hover">
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <p className="font-medium text-foreground/90">{item.checkin_date}</p>
                                    <p className="mt-1 text-token-meta text-muted-foreground">
                                      心情 {formatScore(item.mood_score)} · 精力 {formatScore(item.energy_score)} · 压力 {formatScore(item.stress_score)}
                                    </p>
                                  </div>
                                  <span className="shrink-0 rounded-[var(--radius-pill)] border border-border/40 bg-background/60 px-3 py-1 text-token-meta text-muted-foreground">
                                    #{item.id}
                                  </span>
                                </div>
                                {item.note && (
                                  <p className="mt-3 line-clamp-3 text-token-body-sm leading-relaxed text-muted-foreground">
                                    {item.note}
                                  </p>
                                )}
                              </div>
                            ),
                          }))}
                        />
                      </div>
                    )}
                    </StateSwap>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
            </EntrancePart>
          </PageEntrance>

          {/* 帮助提示 */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, delay: 0.6, ease: FRAMER_MOTION.easing.gentle }}
            className="fixed right-6 bottom-6 z-30"
          >
            <AppTooltip
              content={
                <div className="space-y-1">
                  <p>同一天再次提交会自动覆盖旧记录。</p>
                  <p>保存后会刷新趋势图与最近记录。</p>
                </div>
              }
              side="left"
            >
              <button
                type="button"
                aria-label="打卡说明"
                className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-pill)] border border-border/50 bg-background/70 shadow-sm backdrop-blur-sm transition-all motion-duration-normal hover:border-primary/35 hover:bg-accent/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <Info className="h-4 w-4 text-muted-foreground" />
              </button>
            </AppTooltip>
          </motion.div>

          <ConfirmDialog
            open={isRestartConfirmOpen}
            title="确认重新打卡"
            description="重新打卡会覆盖今天已保存的记录。确认后将重新填写本次情绪打卡。"
            onConfirm={handleConfirmRecheck}
            onCancel={handleCancelRecheck}
          />
        </div>
      </PageScroll>
    </MainLayout>
  );
}

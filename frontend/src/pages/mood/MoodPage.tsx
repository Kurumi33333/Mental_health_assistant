import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, ClipboardList, HeartPulse, MessageCircleMore, TrendingUp } from 'lucide-react';

import MainLayout from '@/components/layout/MainLayout';
import { EmptyState, ErrorFallback, GlassCard, PageEntrance, EntrancePart, PageHeader, StatCard } from '@/components/common';
import { EmotionHeatmap, TrendLineChart } from '@/components/analytics';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/services/api';
import type { MoodCheckinCreate, MoodCheckin, MoodTrendDataPoint as MoodTrendPoint } from '@/types/mood';
import type { TrendDataPoint as AnalyticsTrendPoint } from '@/types/analytics';

const MOOD_SCORE_OPTIONS = [1, 2, 3, 4, 5] as const;
const OPTIONAL_SCORE_OPTIONS = [null, 1, 2, 3, 4, 5] as const;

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

function scoreButtonClass(isSelected: boolean) {
  return isSelected
    ? 'border-primary/45 bg-primary text-primary-foreground hover:bg-primary/90'
    : 'border-border/60 bg-background/45 hover:border-primary/35 hover:bg-accent/55';
}

function scoreValueText(score: number | null): string {
  if (score === null) return '不填写';
  return `${score} 分`;
}

export default function MoodPage() {
  const queryClient = useQueryClient();
  const [checkinDate, setCheckinDate] = useState(toDateKey());
  const [moodScore, setMoodScore] = useState<number>(3);
  const [energyScore, setEnergyScore] = useState<number | null>(3);
  const [stressScore, setStressScore] = useState<number | null>(3);
  const [note, setNote] = useState('');
  const [submitHint, setSubmitHint] = useState<string>('');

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
      setNote('');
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

  const handleSubmit = async () => {
    const payload: MoodCheckinCreate = {
      checkin_date: checkinDate,
      mood_score: moodScore,
      energy_score: energyScore,
      stress_score: stressScore,
      note: note.trim() ? note.trim() : null,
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
            description="每天花一分钟记录自己的状态，系统会自动保存当天记录并生成趋势图。"
            action={
              <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-4 py-2 text-token-body-sm text-[color:var(--text-secondary)]">
                {privacyNotice}
              </div>
            }
          />

          <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,0.95fr)]">
            <EntrancePart delay={100}>
              <GlassCard
                title="今天的状态"
                description="提交当天记录时会覆盖同一天已有记录。"
                hover={false}
                contentClassName="space-y-6"
              >
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="space-y-5 rounded-[var(--radius-xl)] border border-border/60 bg-background/30 p-4">
                    <div className="space-y-2">
                      <label className="text-token-meta font-medium text-muted-foreground">打卡日期</label>
                      <Input type="date" value={checkinDate} onChange={(e) => setCheckinDate(e.target.value)} />
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-token-body-sm font-medium text-foreground/80">
                        <HeartPulse className="h-4 w-4 text-primary/80" />
                        心情分数
                      </div>
                      <div className="grid grid-cols-5 gap-2">
                        {MOOD_SCORE_OPTIONS.map((score) => (
                          <Button
                            key={score}
                            type="button"
                            variant="outline"
                            className={scoreButtonClass(moodScore === score)}
                            onClick={() => setMoodScore(score)}
                          >
                            {score}
                          </Button>
                        ))}
                      </div>
                      <p className="text-token-meta text-muted-foreground">1 分表示很低，5 分表示很好。</p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-token-body-sm font-medium text-foreground/80">
                        <CalendarDays className="h-4 w-4 text-primary/80" />
                        精力 / 压力
                      </div>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {[
                          { key: 'energy', label: '精力', value: energyScore, setValue: setEnergyScore },
                          { key: 'stress', label: '压力', value: stressScore, setValue: setStressScore },
                        ].map((field) => (
                          <div key={field.key} className="space-y-2 rounded-[var(--radius-lg)] border border-border/55 bg-background/40 p-3">
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-token-body-sm font-medium text-foreground/80">{field.label}</span>
                              <span className="text-token-meta text-muted-foreground">{scoreValueText(field.value)}</span>
                            </div>
                            <div className="grid grid-cols-6 gap-1.5">
                              {OPTIONAL_SCORE_OPTIONS.map((option) => (
                                <Button
                                  key={String(option ?? 'none')}
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className={scoreButtonClass(field.value === option)}
                                  onClick={() => field.setValue(option)}
                                >
                                  {option ?? '不填'}
                                </Button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-5 rounded-[var(--radius-xl)] border border-border/60 bg-background/30 p-4">
                    <div className="space-y-2">
                      <label className="text-token-meta font-medium text-muted-foreground">今日备注</label>
                      <Textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="可以写下今天的心情、触发事件，或者你想对自己说的话。"
                        maxLength={1000}
                        className="min-h-[200px]"
                      />
                    </div>

                    <div className="space-y-3 rounded-[var(--radius-lg)] border border-border/55 bg-background/35 p-4">
                      <div className="flex items-center gap-2 text-token-body-sm font-medium text-foreground/80">
                        <MessageCircleMore className="h-4 w-4 text-primary/80" />
                        提交说明
                      </div>
                      <ul className="space-y-2 text-token-body-sm text-muted-foreground leading-relaxed">
                        <li>• 同一天再次提交会自动覆盖旧记录。</li>
                        <li>• 打卡后会刷新趋势图与最近记录列表。</li>
                        <li>• 备注最多 1000 字。</li>
                      </ul>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-token-meta text-muted-foreground">
                        {submitHint || '保存后即可在下方查看趋势变化。'}
                      </p>
                      <Button
                        type="button"
                        onClick={handleSubmit}
                        disabled={submitDisabled}
                        className="sm:min-w-[140px]"
                      >
                        {submitDisabled ? '保存中...' : '保存打卡'}
                      </Button>
                    </div>
                    {upsertMutation.error && (
                      <div className="rounded-[var(--radius-lg)] border border-destructive/30 bg-destructive/8 px-3 py-2 text-token-body-sm text-destructive">
                        {upsertMutation.error.message || '提交情绪打卡失败'}
                      </div>
                    )}
                  </div>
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

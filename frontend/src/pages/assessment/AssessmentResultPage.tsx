import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { CheckCircle2, AlertCircle, ArrowLeft, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import { api } from '@/services/api';
import { toast } from 'sonner';
import { useQuery } from '@tanstack/react-query';
import { PageHeader, PageEntrance, EntrancePart, LoadingState, GlassCard, PageScroll, BreathingGuide } from '@/components/common';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { CardStack } from '@/components/ui/card-stack';
import { formatDate } from '@/lib/helpers';
import { FRAMER_MOTION } from '@/lib/motion-config';
import { cn } from '@/lib/utils';
import { getCategoryMaxScore, getLevelDisplayText, getLevelColor } from '@/lib/assessment-constants';

/** 分数圆环的几何参数。改尺寸只需改这里——半径、圆周、偏移都是推导出来的。 */
const RING_SIZE = 180;
const RING_STROKE = 10;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function AssessmentResultPage() {
  const { resultId } = useParams<{ resultId: string }>();
  const navigate = useNavigate();

  const { data: result, isLoading, error } = useQuery({
    queryKey: ['assessmentResult', resultId],
    queryFn: () => api.getAssessmentResultDetail(parseInt(resultId!)),
    enabled: !!resultId,
  });

  // 错误时提示并跳转。
  // ⚠️ 必须放在 effect 里：navigate / toast 都是副作用，写在渲染体内会变成
  // 「渲染 → navigate → 重渲染 → 又 navigate」的无限循环。查不到结果时（如 404
  // 「测评结果不存在或无权访问」）error 一直是真值，组件会一直重渲染直到 React
  // 抛出 "Maximum update depth exceeded"，整页卡死、控制台被刷爆。
  // 用 replace 跳转，避免把失效的结果页留在浏览器历史里。
  useEffect(() => {
    if (error && !isLoading) {
      console.error('加载结果失败:', error);
      toast.error('加载结果失败');
      navigate('/assessment', { replace: true });
    }
  }, [error, isLoading, navigate]);

  if (isLoading) {
    return (
      <MainLayout>
        <LoadingState text="正在加载测评结果…" />
      </MainLayout>
    );
  }

  if (!result) {
    return null;
  }

  // ⚠️ 配色查 `severity`（闭集枚举），文案用 `result_level`（各量表自定义，信息量更大）。
  // 曾经两者都用 result_level：它是开放集合（「轻度抑郁」「幸福感较低」…），
  // 查 LEVEL_CONFIG 必然落空 → 所有等级标签都退成同一个中性灰。
  const resultSeverity = result.severity;
  const levelLabel = getLevelDisplayText(result.result_level, resultSeverity);
  const maxScore = getCategoryMaxScore(result.category ?? '');
  const scorePercentage = Math.min((result.total_score / maxScore) * 100, 100);
  const clampedPercentage = Math.min(Math.max(scorePercentage, 0), 100);
  const ringDashOffset = RING_CIRCUMFERENCE * (1 - clampedPercentage / 100);

  return (
    <MainLayout>
      <PageScroll>
        <div className="mx-auto w-full max-w-5xl px-4 py-6">
          {/* 全站统一的页面入场容器。flex/gap 放在这里而不是外层 div：
              PageEntrance 渲染的是 w-full 的容器 div，留在外层的话 gap 会失效。 */}
          <PageEntrance className="flex flex-col gap-6">
          {/* 返回按鈕 */}
          <EntrancePart delay={0}>
            <Button variant="ghost" onClick={() => navigate('/assessment')} size="sm" className="self-start">
              <ArrowLeft className="w-4 h-4 mr-2" />
              返回量表列表
            </Button>
          </EntrancePart>

          {/* 标题 */}
          <EntrancePart delay={0}>
            <PageHeader
              title="测评结果"
              description={`完成时间：${formatDate(result.completed_at, 'datetime')}`}
            />
          </EntrancePart>

          {/* 结果卡片堆叠。最前面一张就是原来的「分数卡」，所以首屏观感不变；
              点击（或键盘 Enter / Space）才翻到下一张 —— 原版是 5s 无限自动轮播，
              属于项目禁止的不受控循环，已改为纯用户驱动。
              三张卡是同一个结果的三层信息：得分 → 等级 → 下一步。 */}
          <EntrancePart delay={75}>
            <CardStack
              height={380}
              cardClassName="rounded-[var(--radius-xl)] border border-border/60 bg-card shadow-card"
              items={[
                {
                  id: 'score',
                  label: `本次得分 ${result.total_score} 分，满分 ${maxScore} 分`,
                  content: (
                    <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                      <div className="mb-6 text-token-body-sm text-muted-foreground">{result.template_name}</div>

                      {/* 分数圆环。等级色的 class 挂在外层，弧线、色晕都用 currentColor 继承，
                          这样只需要维护一处等级配色。 */}
                      <div
                        className={cn(
                          'relative flex h-[180px] w-[180px] items-center justify-center',
                          getLevelColor(resultSeverity),
                        )}
                      >
                        {/* 等级色柔和色晕：blur 把色值化开成氛围，而不是一个硬边圆 */}
                        <div
                          aria-hidden="true"
                          className="absolute inset-5 rounded-full bg-current opacity-[0.14] blur-2xl"
                        />

                        <svg
                          viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
                          className="absolute inset-0 h-full w-full -rotate-90"
                          aria-hidden="true"
                        >
                          {/* 轨道：始终可见，避免 0 分时整圈消失 */}
                          <circle
                            cx={RING_SIZE / 2}
                            cy={RING_SIZE / 2}
                            r={RING_RADIUS}
                            fill="none"
                            strokeWidth={RING_STROKE}
                            className="stroke-[color:var(--border-default)]"
                          />
                          {/* 进度弧：首次挂载从「整圈空」补间到目标角度，这就是「揭晓」动效本身。
                              颜色用 color-mix 往暖墨方向压一档——等级色里「轻度」用的是
                              hsl(var(--primary))（#EDE1D3），原样画在卡片底上对比度只有 1.2:1，
                              弧线会看不见。混入 --text-secondary 后既能保留色相、又保证可辨。 */}
                          <motion.circle
                            cx={RING_SIZE / 2}
                            cy={RING_SIZE / 2}
                            r={RING_RADIUS}
                            fill="none"
                            strokeWidth={RING_STROKE}
                            strokeLinecap="round"
                            stroke="color-mix(in srgb, currentColor 62%, var(--text-secondary) 38%)"
                            strokeDasharray={RING_CIRCUMFERENCE}
                            initial={{ strokeDashoffset: RING_CIRCUMFERENCE }}
                            animate={{ strokeDashoffset: ringDashOffset }}
                            transition={{
                              duration: FRAMER_MOTION.duration.slow,
                              ease: FRAMER_MOTION.easing.gentle,
                            }}
                          />
                        </svg>

                        <div className="relative">
                          <div className="text-token-display-score font-semibold tracking-tight text-[color:var(--text-primary)]">
                            <AnimatedNumber value={result.total_score} />
                          </div>
                          <div className="mt-1 text-token-meta text-muted-foreground">
                            / <AnimatedNumber value={maxScore} />
                          </div>
                        </div>
                      </div>

                      <div className="mt-6 text-token-meta text-muted-foreground">本次得分</div>
                    </div>
                  ),
                },
                {
                  id: 'level',
                  label: `风险等级：${levelLabel}`,
                  content: (
                    <div className="flex h-full flex-col items-center justify-center px-8 text-center">
                      <div className="mb-5 text-token-body-sm text-muted-foreground">风险等级</div>

                      <div
                        className={cn(
                          'inline-flex items-center rounded-[var(--radius-pill)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-6 py-3 text-token-display-metric-sm font-semibold',
                          getLevelColor(resultSeverity),
                        )}
                      >
                        {levelLabel}
                      </div>

                      {/* 结果解释在这里给一个摘要，完整版在下方「结果解释」卡片里。 */}
                      <p className="mt-6 line-clamp-5 max-w-md text-token-body-sm leading-relaxed text-muted-foreground">
                        {result.interpretation}
                      </p>
                    </div>
                  ),
                },
                {
                  id: 'next',
                  label: '下一步建议',
                  content: (
                    <div className="flex h-full flex-col items-center justify-center px-8 text-center">
                      <div className="mb-5 text-token-body-sm text-muted-foreground">下一步建议</div>

                      {result.recommendations && result.recommendations.length > 0 ? (
                        <>
                          <p className="line-clamp-4 max-w-md text-token-body-sm leading-relaxed text-foreground/90">
                            {result.recommendations[0]}
                          </p>
                          <p className="mt-6 text-token-meta text-[color:var(--text-tertiary)]">
                            下方「专业建议」有完整内容
                          </p>
                        </>
                      ) : (
                        <p className="max-w-md text-token-body-sm leading-relaxed text-muted-foreground">
                          保持觉察，给自己一点时间。你已经迈出了很重要的一步。
                        </p>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          </EntrancePart>

          {/* 结果解释 */}
          <EntrancePart delay={150}>
            <GlassCard hover={false}>
                <div className="flex items-start gap-3 mb-3">
                  <AlertCircle className="w-5 h-5 text-[color:var(--text-brand)] mt-0.5 flex-shrink-0" />
                  <div>
                    <h2 className="text-token-title-card font-semibold mb-3">结果解释</h2>
                    <p className="text-muted-foreground leading-relaxed text-token-body-sm">{result.interpretation}</p>
                  </div>
                </div>
            </GlassCard>
          </EntrancePart>

          {/* 建议 */}
          {result.recommendations && result.recommendations.length > 0 && (
            <EntrancePart delay={200}>
              <GlassCard hover={false}>
                  <div className="flex items-start gap-3 mb-4">
                    <CheckCircle2 className="w-5 h-5 text-[color:var(--severity-low-ink)] mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <h2 className="text-token-title-card font-semibold mb-4">专业建议</h2>
                      <div className="space-y-3">
                        {result.recommendations.map((rec, index) => (
                          <div key={index} className="flex items-start gap-3">
                            <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                              <span className="text-token-meta font-semibold text-[color:var(--text-brand)]">{index + 1}</span>
                            </div>
                            <p className="text-muted-foreground leading-relaxed flex-1 text-token-body-sm">{rec}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
              </GlassCard>
            </EntrancePart>
          )}

          {/* 呼吸引导。放在「专业建议」之后：用户刚看完自己的结果，
              这里给一个可以立刻做、且不费力的具体动作，比再堆一段文字更体贴。 */}
          <EntrancePart delay={250}>
            <BreathingGuide />
          </EntrancePart>

          {/* 答题详情 */}
          <EntrancePart delay={300}>
            <GlassCard hover={false}>
                <div className="flex items-start gap-3 mb-4">
                  <FileText className="w-5 h-5 text-[color:var(--text-brand)] mt-0.5 flex-shrink-0" />
                  <h2 className="text-token-title-card font-semibold">答题详情</h2>
                </div>
                <div className="space-y-3">
                  {result.answers.map((answer) => (
                    <div key={answer.question_id} className="border-l-2 border-primary/20 pl-4 py-2">
                      <div className="font-medium mb-1 text-token-body-sm text-muted-foreground">第 {answer.question_number} 题</div>
                      <div className="text-token-body-sm mb-2">{answer.question_text}</div>
                      <div className="flex items-center gap-2">
                        <span className="text-token-meta text-muted-foreground">您的回答：</span>
                        <span className="font-semibold text-[color:var(--text-brand)] text-token-body-sm">
                          {answer.answer_label} (<AnimatedNumber value={answer.answer_value} />分)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
            </GlassCard>
          </EntrancePart>

          {/* 操作按鈕 */}
          <EntrancePart delay={350}>
            <div className="flex gap-4 justify-center mb-6">
              <Button variant="outline" onClick={() => navigate('/assessment')}>查看其他量表</Button>
              <Button variant="cta" onClick={() => navigate(`/assessment/${result.template_id}`)}>重新测评</Button>
            </div>
          </EntrancePart>

          {/* 免责声明 */}
          <EntrancePart delay={400}>
            <GlassCard hover={false}>
                <div className="text-token-body-sm text-muted-foreground space-y-2">
                  <p className="font-semibold text-foreground flex items-start gap-2">
                    <span className="text-token-icon-sm">⚠️</span>
                    重要提示
                  </p>
                  <ul className="list-disc list-inside space-y-1.5 ml-6 text-token-meta">
                    <li>本测评结果仅供参考，不能代替专业诊断</li>
                    <li>如果您感到困扰或情况持续，建议咏询专业心理咏询师或医生</li>
                    <li>心理健康问题是可以得到帮助的，请不要犹豫寻求支持</li>
                  </ul>
                </div>
            </GlassCard>
          </EntrancePart>
          </PageEntrance>
        </div>
      </PageScroll>
    </MainLayout>
  );
}

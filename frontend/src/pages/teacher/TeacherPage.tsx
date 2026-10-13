import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import MainLayout from '@/components/layout/MainLayout';
import { EmptyState, GlassCard, LoadingState, PageEntrance, PageHeader, PageScroll, StateSwap, WarmPeopleIcon } from '@/components/common';
import { Button } from '@/components/ui/button';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { api } from '@/services/api';

export default function TeacherPage() {
  const [showMaskedDetails, setShowMaskedDetails] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['teacher-overview', showMaskedDetails],
    queryFn: () => api.getTeacherOverview(showMaskedDetails ? 'masked' : 'aggregate'),
  });

  // 明细区的四种状态（无数据 / 无明细权限 / 无学生 / 有学生）共用一个状态标识。
  // 「无数据」与「无学生」文案相同但成因不同，仍分开给 key，避免权限变化时动画被跳过。
  const detailStateKey = !data
    ? 'teacher-detail-nodata'
    : !data.detail_access_granted
      ? 'teacher-detail-noaccess'
      : data.students.length === 0
        ? 'teacher-detail-emptylist'
        : `teacher-detail-list-${showMaskedDetails ? 'masked' : 'aggregate'}`;

  return (
    <MainLayout>
      <PageScroll>
        <div className="mx-auto w-full max-w-6xl px-4 py-6">
          {/* flex/gap 放在 PageEntrance 上：它渲染的是 w-full 容器 div，
              留在外层的话 gap 会因为多了一层而失效。 */}
          <PageEntrance className="flex flex-col gap-6">
          <PageHeader title="教师看板" description="查看已授权班级的学生心理状态概览" />
          <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-4 py-3 text-token-body-sm text-[color:var(--text-secondary)]">
            教师看板默认仅展示聚合统计；明细需手动切换且仅提供脱敏信息。当前保留期 {data?.retention_days ?? 365} 天，最小样本阈值 {data?.minimum_group_size ?? 5} 人。
          </div>

          {/* ⚠️ 与 AdminPage 同理：加载态**不再 early-return 掉整个 MainLayout**。
              原来是 `if (isLoading) return <MainLayout><LoadingState/></MainLayout>`，
              页面壳会被卸载再装回来，用户看到整页闪一下。现在壳常驻，只有依赖数据的
              内容区走 StateSwap 淡入淡出。 */}
          <StateSwap stateKey={isLoading ? 'teacher-loading' : 'teacher-content'}>
            {isLoading ? (
              <LoadingState text="正在加载教师数据…" />
            ) : (
              <div className="flex flex-col gap-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <GlassCard title="授权范围数量" hover={false}>
                    <div className="text-token-display-metric font-semibold text-[color:var(--text-primary)]">
                      <AnimatedNumber value={data?.scope_count ?? 0} />
                    </div>
                  </GlassCard>
                  <GlassCard title="学生总数" hover={false}>
                    <div className="text-token-display-metric font-semibold text-[color:var(--text-primary)]">
                      <AnimatedNumber value={data?.total_students ?? 0} />
                    </div>
                  </GlassCard>
                  <GlassCard title="高风险学生" hover={false}>
                    <div className="text-token-display-metric font-semibold text-[color:var(--severity-high-ink)]">
                      <AnimatedNumber value={data?.high_risk_students ?? 0} />
                    </div>
                  </GlassCard>
                  <GlassCard title="中风险学生" hover={false}>
                    <div className="text-token-display-metric font-semibold text-[color:var(--severity-mid-ink)]">
                      <AnimatedNumber value={data?.medium_risk_students ?? 0} />
                    </div>
                  </GlassCard>
                </div>

                <GlassCard title="学生明细（脱敏）" description="仅展示当前教师有权限访问的数据" hover={false}>
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-token-meta text-[color:var(--text-tertiary)]">
                      当前级别：{data?.detail_level === 'masked' ? '脱敏明细' : '聚合统计'}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-[var(--radius-pill)]"
                      onClick={() => setShowMaskedDetails((prev) => !prev)}
                    >
                      {showMaskedDetails ? '切换为仅聚合' : '查看脱敏明细'}
                    </Button>
                  </div>

                  <StateSwap stateKey={detailStateKey}>
                    {!data ? (
                      <EmptyState icon={WarmPeopleIcon} title="暂无可见学生" description="请联系管理员分配班级范围后再查看" />
                    ) : !data.detail_access_granted ? (
                      <EmptyState
                        icon={WarmPeopleIcon}
                        title="当前仅可查看聚合统计"
                        description={`如需脱敏明细，请确保样本数量达到 ${data.minimum_group_size} 人并切换展示级别。`}
                      />
                    ) : data.students.length === 0 ? (
                      <EmptyState icon={WarmPeopleIcon} title="暂无可见学生" description="请联系管理员分配班级范围后再查看" />
                    ) : (
                      <div className="max-h-[32rem] space-y-2 overflow-y-auto pr-1">
                        {data.students.map((student, index) => (
                          <div
                            key={student.user_id ?? `${student.email ?? 'masked-student'}-${index}`}
                            className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-2"
                          >
                            <div className="text-token-body-sm text-[color:var(--text-primary)]">{student.name || student.email || '脱敏学生'}</div>
                            <div className="mt-1 text-token-meta text-[color:var(--text-tertiary)]">
                              {student.department || '未分配'} / {student.grade || '未分配'} / {student.class_name || '未分配'} · 风险：{student.risk_bucket}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </StateSwap>
                </GlassCard>
              </div>
            )}
          </StateSwap>
          </PageEntrance>
        </div>
      </PageScroll>
    </MainLayout>
  );
}

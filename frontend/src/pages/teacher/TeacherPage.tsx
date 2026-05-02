import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';

import MainLayout from '@/components/layout/MainLayout';
import { EmptyState, GlassCard, PageHeader } from '@/components/common';
import { Button } from '@/components/ui/button';
import { api } from '@/services/api';

export default function TeacherPage() {
  const [showMaskedDetails, setShowMaskedDetails] = useState(false);

  const { data } = useQuery({
    queryKey: ['teacher-overview', showMaskedDetails],
    queryFn: () => api.getTeacherOverview(showMaskedDetails ? 'masked' : 'aggregate'),
  });

  return (
    <MainLayout>
      <div className="h-full w-full overflow-y-auto overflow-x-hidden [scrollbar-gutter:stable]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6">
          <PageHeader title="教师看板" description="查看已授权班级的学生心理状态概览" />
          <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-4 py-3 text-token-body-sm text-[color:var(--text-secondary)]">
            教师看板默认仅展示聚合统计；明细需手动切换且仅提供脱敏信息。当前保留期 {data?.retention_days ?? 365} 天，最小样本阈值 {data?.minimum_group_size ?? 5} 人。
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <GlassCard title="授权范围数量" hover={false}>
              <div className="text-2xl font-semibold text-[color:var(--text-primary)]">{data?.scope_count ?? 0}</div>
            </GlassCard>
            <GlassCard title="学生总数" hover={false}>
              <div className="text-2xl font-semibold text-[color:var(--text-primary)]">{data?.total_students ?? 0}</div>
            </GlassCard>
            <GlassCard title="高风险学生" hover={false}>
              <div className="text-2xl font-semibold text-[color:var(--severity-high)]">{data?.high_risk_students ?? 0}</div>
            </GlassCard>
            <GlassCard title="中风险学生" hover={false}>
              <div className="text-2xl font-semibold text-[color:var(--severity-mid)]">{data?.medium_risk_students ?? 0}</div>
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

            {!data ? (
              <EmptyState icon={Users} title="暂无可见学生" description="请联系管理员分配班级范围后再查看" />
            ) : !data.detail_access_granted ? (
              <EmptyState
                icon={Users}
                title="当前仅可查看聚合统计"
                description={`如需脱敏明细，请确保样本数量达到 ${data.minimum_group_size} 人并切换展示级别。`}
              />
            ) : data.students.length === 0 ? (
              <EmptyState icon={Users} title="暂无可见学生" description="请联系管理员分配班级范围后再查看" />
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
          </GlassCard>
        </div>
      </div>
    </MainLayout>
  );
}

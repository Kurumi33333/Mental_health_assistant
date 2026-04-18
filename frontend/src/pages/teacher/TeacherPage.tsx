import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';

import MainLayout from '@/components/layout/MainLayout';
import { EmptyState, GlassCard, PageHeader } from '@/components/common';
import { api } from '@/services/api';

export default function TeacherPage() {
  const { data } = useQuery({
    queryKey: ['teacher-overview'],
    queryFn: () => api.getTeacherOverview(),
  });

  return (
    <MainLayout>
      <div className="h-full overflow-y-auto px-6 py-6">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
          <PageHeader title="教师看板" description="查看已授权班级的学生心理状态概览" />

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

          <GlassCard title="学生列表" description="仅展示当前教师有权限访问的数据" hover={false}>
            {!data || data.students.length === 0 ? (
              <EmptyState icon={Users} title="暂无可见学生" description="请联系管理员分配班级范围后再查看" />
            ) : (
              <div className="max-h-[32rem] space-y-2 overflow-y-auto pr-1">
                {data.students.map((student) => (
                  <div
                    key={student.user_id}
                    className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-2"
                  >
                    <div className="text-sm text-[color:var(--text-primary)]">{student.name || student.email}</div>
                    <div className="mt-1 text-xs text-[color:var(--text-tertiary)]">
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

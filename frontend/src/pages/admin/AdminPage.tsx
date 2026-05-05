import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';

import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, type UserListItem, type UserPermissionUpdatePayload } from '@/services/api';
import { EmptyState, GlassCard, PageHeader } from '@/components/common';
import { Palette, Shield, Users } from 'lucide-react';

export default function AdminPage() {
  const [selectedUser, setSelectedUser] = useState<UserListItem | null>(null);
  const [reason, setReason] = useState('');
  const [role, setRole] = useState<'student' | 'teacher' | 'admin'>('student');
  const [department, setDepartment] = useState('');
  const [grade, setGrade] = useState('');
  const [className, setClassName] = useState('');

  const { data: users = [], refetch: refetchUsers } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => api.getAdminUsers(),
  });

  const { data: overview } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => api.getCampusOverview({ days: 30, detail_level: 'aggregate' }),
  });

  const { data: logs = [] } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () => api.getAuditLogs({ limit: 20 }),
  });

  const selectedScopesText = useMemo(
    () => [department || '全部系别', grade || '全部年级', className || '全部班级'].join(' / '),
    [department, grade, className],
  );

  const handleSelectUser = (user: UserListItem) => {
    setSelectedUser(user);
    setRole(user.role);
    setDepartment(user.department ?? '');
    setGrade(user.grade ?? '');
    setClassName(user.class_name ?? '');
    setReason('');
  };

  const handleSave = async () => {
    if (!selectedUser) {
      return;
    }
    if (reason.trim().length === 0) {
      toast.error('请填写操作原因，便于审计追溯');
      return;
    }
    const confirmed = window.confirm(
      `请确认授权变更：\n用户：${selectedUser.name || selectedUser.email}\n角色：${selectedUser.role} -> ${role}\n范围：${selectedScopesText}\n原因：${reason.trim()}`
    );
    if (!confirmed) {
      return;
    }
    const payload: UserPermissionUpdatePayload = {
      role,
      account_status: selectedUser.account_status,
      reason: reason.trim(),
      department: department || null,
      grade: grade || null,
      class_name: className || null,
      teacher_scopes:
        role === 'teacher'
          ? [{ department: department || null, grade: grade || null, class_name: className || null }]
          : [],
    };
    await api.updateUserPermission(selectedUser.id, payload);
    toast.success('授权更新成功');
    await refetchUsers();
  };

  return (
    <MainLayout>
      <div className="h-full w-full overflow-y-auto overflow-x-hidden [scrollbar-gutter:stable]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6">
          <PageHeader title="管理员中心" description="管理账号权限与查看全局心理数据概览" />
          <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-4 py-3 text-token-body-sm text-[color:var(--text-secondary)]">
            依据校园隐私合规要求，管理员总览默认展示聚合统计；学生明细需按最小必要原则单独申请与记录。测评数据默认保留 {overview?.retention_days ?? 365} 天。
          </div>
          <div className="flex justify-end">
            <Button asChild variant="outline" className="rounded-[var(--radius-pill)]">
              <Link to="/admin/design-system">
                <Palette className="mr-2 h-4 w-4" />
                Design Token 预览
              </Link>
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <GlassCard title="学生总数" hover={false}>
              <div className="text-2xl font-semibold text-[color:var(--text-primary)]">{overview?.total_students ?? 0}</div>
            </GlassCard>
            <GlassCard title="教师总数" hover={false}>
              <div className="text-2xl font-semibold text-[color:var(--text-primary)]">{overview?.total_teachers ?? 0}</div>
            </GlassCard>
            <GlassCard title="高风险学生" hover={false}>
              <div className="text-2xl font-semibold text-[color:var(--severity-high)]">{overview?.high_risk_students ?? 0}</div>
            </GlassCard>
            <GlassCard title="近30天测评次数" hover={false}>
              <div className="text-2xl font-semibold text-[color:var(--text-primary)]">{overview?.total_assessments ?? 0}</div>
            </GlassCard>
          </div>

          <div className="grid gap-6 overflow-visible lg:grid-cols-2">
            <div className="space-y-6 overflow-visible">
              <GlassCard title="选择用户" description="选择需要调整权限的账号" hover={false}>
                {users.length === 0 ? (
                  <EmptyState icon={Users} title="暂无用户" description="当前没有可管理的用户账号" />
                ) : (
                  <div className="-m-4 max-h-[26rem] space-y-2 overflow-y-auto p-4 pr-5 [scrollbar-gutter:stable]">
                      {users.map((item) => {
                        const isSelected = selectedUser?.id === item.id;
                        return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={isSelected}
                          className={`glass-surface flex w-full items-center justify-between rounded-[var(--radius-lg)] border px-3 py-2 text-left transition-[border-color,background-color,box-shadow,transform] motion-duration-fast hover:border-[hsl(var(--primary)/0.45)] hover:bg-[var(--glass-bg-hover)] ${
                            isSelected
                              ? 'border-[hsl(var(--primary)/0.72)] bg-primary/10 shadow-[0_0_0_1px_hsl(var(--primary)/0.35),0_var(--space-2)_var(--space-4)_hsl(var(--primary)/0.14)] translate-x-1'
                              : 'border-border/70'
                          }`}
                          onClick={() => handleSelectUser(item)}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              aria-hidden="true"
                              className={`h-2 w-2 shrink-0 rounded-full transition-[background-color,box-shadow] motion-duration-fast ${
                                isSelected
                                  ? 'bg-primary shadow-[0_0_0_4px_hsl(var(--primary)/0.14)]'
                                  : 'bg-border/70'
                              }`}
                            />
                            <span className={`truncate text-token-body-sm ${isSelected ? 'font-semibold text-primary' : 'text-[color:var(--text-primary)]'}`}>
                              {item.name || item.email}
                            </span>
                          </span>
                          <span className={`text-token-meta ${isSelected ? 'font-semibold text-primary' : 'text-[color:var(--text-tertiary)]'}`}>{item.role}</span>
                        </button>
                        );
                      })}
                  </div>
                )}
              </GlassCard>

              <GlassCard title="权限操作" description="修改选中用户的角色与可见范围" hover={false}>
                {!selectedUser ? (
                  <p className="text-token-body-sm text-[color:var(--text-tertiary)]">未选择用户</p>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <Label htmlFor="admin-role">角色</Label>
                      <div className="flex flex-wrap gap-2">
                        {(['student', 'teacher', 'admin'] as const).map((itemRole) => (
                          <Button
                            key={itemRole}
                            type="button"
                            variant={role === itemRole ? 'default' : 'outline'}
                            className="rounded-[var(--radius-pill)]"
                            onClick={() => setRole(itemRole)}
                          >
                            {itemRole}
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-3">
                      <div className="space-y-1">
                        <Label htmlFor="admin-department">系别</Label>
                        <Input id="admin-department" value={department} onChange={(e) => setDepartment(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="admin-grade">年级</Label>
                        <Input id="admin-grade" value={grade} onChange={(e) => setGrade(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="admin-class">班级</Label>
                        <Input id="admin-class" value={className} onChange={(e) => setClassName(e.target.value)} />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="admin-reason">操作原因（审计）</Label>
                      <Input id="admin-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
                      <p className="text-token-meta text-[color:var(--text-tertiary)]">当前范围：{selectedScopesText}</p>
                      <p className="text-token-meta text-[color:var(--text-tertiary)]">保存前会进行二次确认，变更会写入审计日志。</p>
                    </div>

                    <Button type="button" className="w-full rounded-[var(--radius-md)]" onClick={handleSave}>
                      保存权限变更
                    </Button>
                  </div>
                )}
              </GlassCard>
            </div>

            <GlassCard title="审计日志（最近20条）" description="记录授权和敏感操作，支持追溯" hover={false}>
              {logs.length === 0 ? (
                <EmptyState icon={Shield} title="暂无审计记录" description="权限变更后会自动生成审计日志" />
              ) : (
                <div className="max-h-[26rem] space-y-2 overflow-y-auto pr-1">
                  {logs.map((item) => (
                    <div key={item.id} className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-2">
                      <div className="text-token-body-sm text-[color:var(--text-primary)]">{item.action}</div>
                      <div className="mt-1 text-token-meta text-[color:var(--text-tertiary)]">
                        actor={item.actor_user_id ?? '-'} target={item.target_user_id ?? '-'} reason={item.reason || '未填写'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

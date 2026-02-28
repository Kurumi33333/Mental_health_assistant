import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { User, Mail, Calendar, MessageSquare, ClipboardList, Eye, EyeOff } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import { api } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';

import { PageHeader, EmptyState, StatCard, InfoItem, PageEntrance, EntrancePart, GlassCard, LoadingState } from '@/components/common';
import { formatDate } from '@/lib/helpers';

// ─── 编辑资料对话框 ────────────────────────────────────────────────────────────
function EditProfileDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, updateUser } = useAuth();
  const { addToast } = useToast();
  const [name, setName] = useState(user?.name || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleOpen = () => {
    // 每次打开时重置为当前值
    setName(user?.name || '');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('昵称不能为空');
      return;
    }
    if (trimmed.length > 100) {
      setError('昵称不能超过 100 个字符');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const updated = await api.updateProfile({ name: trimmed });
      updateUser(updated);
      addToast('资料更新成功', 'success');
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '更新失败，请稍后重试';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); else handleOpen(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>编辑资料</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="edit-email">邮箱</Label>
            <Input
              id="edit-email"
              value={user?.email || ''}
              disabled
              className="opacity-60 cursor-not-allowed"
            />
            <p className="text-xs text-muted-foreground">邮箱不可修改</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-name">昵称</Label>
            <Input
              id="edit-name"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(''); }}
              placeholder="请输入昵称"
              maxLength={100}
              autoComplete="nickname"
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              取消
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? '保存中…' : '保存'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── 修改密码对话框 ────────────────────────────────────────────────────────────
function ChangePasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addToast } = useToast();
  const [form, setForm] = useState({ old_password: '', new_password: '', confirm: '' });
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setForm({ old_password: '', new_password: '', confirm: '' });
    setErrors({});
    setShowOld(false);
    setShowNew(false);
    setShowConfirm(false);
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.old_password) errs.old_password = '请输入当前密码';
    else if (form.old_password.length < 6) errs.old_password = '密码至少 6 位';

    if (!form.new_password) errs.new_password = '请输入新密码';
    else if (form.new_password.length < 6) errs.new_password = '新密码至少 6 位';
    else if (form.new_password === form.old_password) errs.new_password = '新密码不能与当前密码相同';

    if (!form.confirm) errs.confirm = '请再次输入新密码';
    else if (form.confirm !== form.new_password) errs.confirm = '两次输入的密码不一致';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChange = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => { const next = { ...prev }; delete next[field]; return next; });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await api.changePassword({ old_password: form.old_password, new_password: form.new_password });
      addToast('密码修改成功', 'success');
      reset();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '修改失败，请稍后重试';
      setErrors({ old_password: msg });
    } finally {
      setLoading(false);
    }
  };

  const PasswordInput = ({
    id, value, onChange, placeholder, show, onToggle, error,
  }: {
    id: string; value: string; onChange: React.ChangeEventHandler<HTMLInputElement>;
    placeholder: string; show: boolean; onToggle: () => void; error?: string;
  }) => (
    <div className="space-y-1.5">
      <div className="relative">
        <Input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={id === 'old-pw' ? 'current-password' : 'new-password'}
          className="pr-10"
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          tabIndex={-1}
          aria-label={show ? '隐藏密码' : '显示密码'}
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) { reset(); onClose(); } }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>修改密码</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="old-pw">当前密码</Label>
            <PasswordInput
              id="old-pw"
              value={form.old_password}
              onChange={handleChange('old_password')}
              placeholder="请输入当前密码"
              show={showOld}
              onToggle={() => setShowOld((v) => !v)}
              error={errors.old_password}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-pw">新密码</Label>
            <PasswordInput
              id="new-pw"
              value={form.new_password}
              onChange={handleChange('new_password')}
              placeholder="至少 6 位"
              show={showNew}
              onToggle={() => setShowNew((v) => !v)}
              error={errors.new_password}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm-pw">确认新密码</Label>
            <PasswordInput
              id="confirm-pw"
              value={form.confirm}
              onChange={handleChange('confirm')}
              placeholder="再次输入新密码"
              show={showConfirm}
              onToggle={() => setShowConfirm((v) => !v)}
              error={errors.confirm}
            />
          </div>
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => { reset(); onClose(); }} disabled={loading}>
              取消
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? '提交中…' : '确认修改'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── 个人中心页面 ──────────────────────────────────────────────────────────────
export default function ProfilePage() {
  const { user } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);

  const { data, isLoading } = useApi(
    () => Promise.all([
      api.getConversations(),
      api.getAssessmentStatistics(),
      api.getAssessmentResults(),
    ]),
    {
      onError: (error) => {
        console.error('获取数据失败:', error);
      }
    }
  );

  const [conversations, assessmentStats, assessmentHistory] = data || [[], null, []];
  const conversationCount = conversations?.length || 0;
  const assessmentCount = assessmentStats?.total_assessments || 0;

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex-1 overflow-auto scrollbar-hide">
          <div className="max-w-4xl mx-auto p-8">
            <LoadingState text="加载个人信息..." />
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="flex-1 overflow-auto scrollbar-hide">
        <div className="max-w-4xl mx-auto p-8">
          <PageEntrance>
            <PageHeader title="个人中心" description="查看您的个人信息和使用记录" />

            <div className="space-y-6">
              <EntrancePart delay={100}>
                <GlassCard title="个人信息" hover={false} className="mb-6">
                  <div className="space-y-4">
                    <InfoItem icon={User} label="姓名" value={user?.name || '未设置'} />
                    <InfoItem icon={Mail} label="邮箱" value={user?.email || '未知'} />
                    <InfoItem icon={Calendar} label="注册时间" value={user?.created_at || '未知'} />
                  </div>
                </GlassCard>
              </EntrancePart>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <EntrancePart delay={200}>
                  <StatCard
                    icon={MessageSquare}
                    title="对话统计"
                    description="AI 咨询使用记录"
                    value={conversationCount}
                    subtitle="总对话次数"
                  />
                </EntrancePart>
                <EntrancePart delay={300}>
                  <StatCard
                    icon={ClipboardList}
                    title="测评统计"
                    description="心理测评记录"
                    value={assessmentCount}
                    subtitle="完成测评次数"
                  />
                </EntrancePart>
              </div>

              <EntrancePart delay={400}>
                <GlassCard title="测评历史" hover={false}>
                  {assessmentHistory.length > 0 ? (
                    <div className="space-y-3">
                      {assessmentHistory.map((record) => (
                        <div key={record.id} className="flex items-center justify-between p-4 bg-black/[0.02] dark:bg-white/[0.02] hover:bg-black/[0.04] dark:hover:bg-white/[0.04] rounded-2xl border border-black/[0.05] dark:border-white/[0.05] transition-colors group">
                          <div className="flex-1">
                            <div className="font-semibold text-sm mb-1 group-hover:text-primary transition-colors">{record.template_name}</div>
                            <div className="text-[11px] text-muted-foreground/60 uppercase tracking-wider font-medium">
                              完成时间: {formatDate(record.completed_at, 'datetime')}
                            </div>
                          </div>
                          <div className="text-right ml-4">
                            <div className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">{record.total_score}</div>
                            <div className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">{record.result_level || '已评估'}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState icon={ClipboardList} title="暂无测评记录" description="完成心理测评后记录将显示在这里" />
                  )}
                </GlassCard>
              </EntrancePart>

              <EntrancePart delay={500}>
                <div className="mt-8 flex gap-4">
                  <Button
                    variant="outline"
                    className="flex-1 rounded-xl py-6 border-black/[0.08] dark:border-white/[0.12] hover:bg-black/[0.02] dark:hover:bg-white/[0.05] transition-all"
                    onClick={() => setEditOpen(true)}
                  >
                    编辑资料
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 rounded-xl py-6 border-black/[0.08] dark:border-white/[0.12] hover:bg-black/[0.02] dark:hover:bg-white/[0.05] transition-all"
                    onClick={() => setPwOpen(true)}
                  >
                    修改密码
                  </Button>
                </div>
              </EntrancePart>
            </div>
          </PageEntrance>
        </div>
      </div>

      <EditProfileDialog open={editOpen} onClose={() => setEditOpen(false)} />
      <ChangePasswordDialog open={pwOpen} onClose={() => setPwOpen(false)} />
    </MainLayout>
  );
}


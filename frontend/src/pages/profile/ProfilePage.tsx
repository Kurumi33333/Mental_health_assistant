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
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { toast } from 'sonner';
import { useForm, validators } from '@/hooks/useForm';
import { MOTION_FOUNDATION } from '@/lib/motion-config';
import { cn } from '@/lib/utils';

import { PageHeader, EmptyState, StatCard, InfoItem, PageEntrance, EntrancePart, GlassCard, RevealList, RevealListItem } from '@/components/common';
import { formatDate } from '@/lib/helpers';

const getResultLevelBadgeStyle = (level?: string | null): React.CSSProperties => {
  const normalized = String(level || '').toLowerCase();
  if (!normalized) {
    return { backgroundColor: 'hsl(var(--primary) / 0.12)', color: 'hsl(var(--primary))' };
  }

  const lowLevels = ['minimal', 'mild'];
  const midLevels = ['moderate'];
  const highLevels = ['moderately_severe', 'severe'];

  let toneVar = '--severity-mid';
  if (lowLevels.includes(normalized)) toneVar = '--severity-low';
  if (highLevels.includes(normalized)) toneVar = '--severity-high';
  if (midLevels.includes(normalized)) toneVar = '--severity-mid';

  return {
    backgroundColor: `color-mix(in oklab, var(${toneVar}) 18%, transparent)`,
    color: `var(${toneVar})`,
  };
};

// ─── 密码输入框（带显示/隐藏切换）────────────────────────────────────────────
interface PasswordInputFieldProps {
  id: string;
  name?: string;
  value: string;
  onChange: React.ChangeEventHandler<HTMLInputElement>;
  placeholder: string;
  show: boolean;
  onToggle: () => void;
  error?: string;
}

const PasswordInputField: React.FC<PasswordInputFieldProps> = ({
  id, name, value, onChange, placeholder, show, onToggle, error,
}) => (
  <div className="space-y-1.5">
    <div className="relative">
      <Input
        id={id}
        name={name || id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={id === 'old-pw' ? 'current-password' : 'new-password'}
        className="pr-10"
      />
      <Button
        type="button"
        variant="iconGhost"
        size="iconSm"
        onClick={onToggle}
        className="absolute right-2 top-1/2 h-7 w-7 -translate-y-1/2"
        tabIndex={-1}
        aria-label={show ? '隐藏密码' : '显示密码'}
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </Button>
    </div>
    {error && <p className="text-token-meta text-destructive">{error}</p>}
  </div>
);

// ─── 编辑资料对话框 ────────────────────────────────────────────────────────────
function EditProfileDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, updateUser } = useAuth();

  const { values, errors, handleChange, handleSubmit, isSubmitting, reset, setValues } = useForm({
    initialValues: { name: user?.name || '' },
    validate: (v) => {
      const errs: Partial<Record<string, string>> = {};
      const trimmed = v.name.trim();
      if (!trimmed) errs.name = '昵称不能为空';
      else if (trimmed.length > 100) errs.name = '昵称不能超过 100 个字符';
      return errs;
    },
    onSubmit: async (v) => {
      const updated = await api.updateProfile({ name: v.name.trim() });
      updateUser(updated);
    },
    onSuccess: () => {
      toast.success('资料更新成功');
      onClose();
    },
  });

  return (
    <Dialog open={open} onOpenChange={(v) => {
      if (!v) onClose();
      else { reset(); setValues({ name: user?.name || '' }); }
    }}>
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
            <p className="text-token-meta text-muted-foreground">邮箱不可修改</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-name">昵称</Label>
            <Input
              id="edit-name"
              name="name"
              value={values.name}
              onChange={handleChange}
              placeholder="请输入昵称"
              maxLength={100}
              autoComplete="nickname"
            />
            {errors.name && <p className="text-token-meta text-destructive">{errors.name}</p>}
          </div>
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              取消
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? '保存中…' : '保存'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── 修改密码对话框 ────────────────────────────────────────────────────────────
function ChangePasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { values, errors, handleChange, handleSubmit, isSubmitting, reset, setFieldError } = useForm({
    initialValues: { old_password: '', new_password: '', confirm: '' },
    validate: (v) => {
      const errs: Partial<Record<string, string>> = {};
      if (!v.old_password) errs.old_password = '请输入当前密码';
      else { const e = validators.password(v.old_password); if (e) errs.old_password = e; }

      if (!v.new_password) errs.new_password = '请输入新密码';
      else { const e = validators.password(v.new_password); if (e) errs.new_password = e; }
      if (!errs.new_password && v.new_password === v.old_password) errs.new_password = '新密码不能与当前密码相同';

      if (!v.confirm) errs.confirm = '请再次输入新密码';
      else if (v.confirm !== v.new_password) errs.confirm = '两次输入的密码不一致';
      return errs;
    },
    onSubmit: async (v) => {
      await api.changePassword({ old_password: v.old_password, new_password: v.new_password });
    },
    onSuccess: () => {
      toast.success('密码修改成功');
      handleClose();
    },
    onError: (err) => {
      setFieldError('old_password', err.message || '修改失败，请稍后重试');
    },
  });

  const handleClose = () => {
    reset();
    setShowOld(false);
    setShowNew(false);
    setShowConfirm(false);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>修改密码</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="old-pw">当前密码</Label>
            <PasswordInputField
              id="old-pw"
              name="old_password"
              value={values.old_password}
              onChange={handleChange}
              placeholder="请输入当前密码"
              show={showOld}
              onToggle={() => setShowOld((v) => !v)}
              error={errors.old_password}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-pw">新密码</Label>
            <PasswordInputField
              id="new-pw"
              name="new_password"
              value={values.new_password}
              onChange={handleChange}
              placeholder="至少 8 位，包含字母和数字"
              show={showNew}
              onToggle={() => setShowNew((v) => !v)}
              error={errors.new_password}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm-pw">确认新密码</Label>
            <PasswordInputField
              id="confirm-pw"
              name="confirm"
              value={values.confirm}
              onChange={handleChange}
              placeholder="再次输入新密码"
              show={showConfirm}
              onToggle={() => setShowConfirm((v) => !v)}
              error={errors.confirm}
            />
          </div>
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
              取消
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? '提交中…' : '确认修改'}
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

  const { data: conversations } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => api.getConversations(),
  });
  const { data: assessmentStats } = useQuery({
    queryKey: ['assessmentStats'],
    queryFn: () => api.getAssessmentStatistics(),
  });
  const { data: assessmentHistory } = useQuery({
    queryKey: ['assessmentHistory'],
    queryFn: () => api.getAssessmentResults(),
  });

  const conversationCount = conversations?.length ?? 0;
  const assessmentCount = assessmentStats?.total_assessments ?? 0;

  return (
    <MainLayout>
      <div className="h-full w-full overflow-y-auto overflow-x-hidden [scrollbar-gutter:stable]">
        <div className="mx-auto w-full max-w-5xl px-4 py-6">
          <PageEntrance>
            <PageHeader title="个人中心" description="查看您的个人信息和使用记录" />

            <div className="space-y-6">
              <EntrancePart delay={100}>
                <GlassCard title="个人信息" hover={false} className="mb-6">
                  <div className="space-y-4">
                    <InfoItem icon={User} label="姓名" value={user?.name || '未设置'} />
                    <InfoItem icon={Mail} label="邮箱" value={user?.email || '未知'} />
                    <InfoItem icon={Calendar} label="注册时间" value={formatDate(user?.created_at, 'date') || '未知'} />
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
                      {(assessmentHistory?.length ?? 0) > 0 ? (
                        <RevealList className="space-y-3">
                          {(assessmentHistory ?? []).map((record) => (
                            <RevealListItem key={record.id}>
                              <div className={cn(
                                'group flex items-center justify-between rounded-[var(--radius-xl)] border border-border/60 bg-card/40 p-4 transition-[background-color,border-color,color,box-shadow,transform] motion-duration-normal motion-ease-out hover:bg-card/65 hover:border-border/80',
                                MOTION_FOUNDATION.css.hover.cardSubtle.className,
                                MOTION_FOUNDATION.css.hover.cardSubtle.hover,
                                MOTION_FOUNDATION.css.hover.cardSubtle.active,
                                MOTION_FOUNDATION.css.hover.cardSubtle.groupActive,
                              )}>
                                <div className="flex-1">
                                  <div className={cn(
                                    'font-semibold text-token-body-sm mb-1 group-hover:text-primary transition-colors',
                                    MOTION_FOUNDATION.css.hover.cardSubtle.groupActive,
                                  )}>{record.template_name}</div>
                                  <div className="text-token-meta text-muted-foreground/60 uppercase tracking-wider font-medium">
                                    完成时间: {formatDate(record.completed_at, 'datetime')}
                                  </div>
                                </div>
                                <div className="text-right ml-4">
                                  <div className={cn(
                                    'text-xl font-semibold text-foreground group-hover:text-primary transition-colors',
                                    MOTION_FOUNDATION.css.hover.cardSubtle.groupActive,
                                  )}>{record.total_score}</div>
                                  <div
                                    className="text-token-meta px-2 py-0.5 rounded-full font-medium"
                                    style={getResultLevelBadgeStyle(record.result_level)}
                                  >
                                    {record.result_level || '已评估'}
                                  </div>
                                </div>
                              </div>
                            </RevealListItem>
                          ))}
                        </RevealList>
                      ) : (
                        <EmptyState icon={ClipboardList} title="暂无测评记录" description="完成心理测评后记录将显示在这里" />
                      )}
                </GlassCard>
              </EntrancePart>

              <EntrancePart delay={500}>
                <div className="mt-8 flex gap-4">
                  <Button
                    variant="outline"
                    className={cn(
                      'flex-1 rounded-[var(--radius-lg)] border-border/70 py-6 hover:bg-accent/45',
                      MOTION_FOUNDATION.css.hover.button.className,
                      MOTION_FOUNDATION.css.hover.button.hover,
                      MOTION_FOUNDATION.css.hover.button.active,
                    )}
                    onClick={() => setEditOpen(true)}
                  >
                    编辑资料
                  </Button>
                  <Button
                    variant="outline"
                    className={cn(
                      'flex-1 rounded-[var(--radius-lg)] border-border/70 py-6 hover:bg-accent/45',
                      MOTION_FOUNDATION.css.hover.button.className,
                      MOTION_FOUNDATION.css.hover.button.hover,
                      MOTION_FOUNDATION.css.hover.button.active,
                    )}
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



import { useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { StatefulButton } from '@/components/ui/stateful-button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { User, Calendar, MessageSquare, ClipboardList, Eye, EyeOff, ShieldCheck, Activity, Building2, GraduationCap, Users } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { toast } from 'sonner';
import { useForm, validators } from '@/hooks/useForm';
import { MOTION_FOUNDATION } from '@/lib/motion-config';
import { getSeverityTone } from '@/lib/assessment-constants';
import { cn } from '@/lib/utils';
import type { User as AuthUser } from '@/types/auth';

import { PageHeader, EmptyState, StatCard, InfoItem, PageEntrance, EntrancePart, GlassCard, LoadingState, PageScroll, StateSwap, WarmNoteIcon } from '@/components/common';
import { Avatar } from '@/components/ui/Avatar';
import { Timeline } from '@/components/ui/timeline';
import { formatDate } from '@/lib/helpers';

/**
 * 测评历史的风险等级徽章配色。
 *
 * ⚠️ 入参必须是 **`severity`（归一化枚举）**，不是 `result_level`。
 * 这里以前传的是 `result_level`（各量表自定义中文文案），而下面按英文键分组，
 * 于是**永远匹配不上**、所有徽章都落到同一个中性米色 —— 低风险和高风险长得一模一样。
 * 映射已收敛到 `getSeverityTone`，勿在本文件再维护第二份。
 */
const getResultLevelBadgeStyle = (severity?: string | null): React.CSSProperties => {
  const tone = getSeverityTone(severity);
  if (!tone) {
    // 底色可以用浅色底纹，文字必须用墨色：hsl(var(--primary)) 是 #EDE1D3，当文字约 1.2:1。
    return { backgroundColor: 'hsl(var(--primary) / 0.12)', color: 'var(--text-brand)' };
  }

  return {
    backgroundColor: `color-mix(in oklab, var(${tone.tone}) 18%, transparent)`,
    color: `var(${tone.ink})`,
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
            <StatefulButton
              type="submit"
              status={isSubmitting ? 'loading' : 'idle'}
              loadingText="保存中…"
            >
              保存
            </StatefulButton>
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
            <StatefulButton
              type="submit"
              status={isSubmitting ? 'loading' : 'idle'}
              loadingText="提交中…"
            >
              确认修改
            </StatefulButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── 个人中心页面 ──────────────────────────────────────────────────────────────

/**
 * 账号角色 / 账号状态的中文文案。
 *
 * `User` 类型里这两个字段是英文枚举（`student` / `active`…），
 * 直接渲染会把 `student`、`active` 这类内部代码露给用户。
 * 目前只有本页用到，故就近放置；若其它页面也要用，请提到 `lib/` 收敛为唯一来源。
 */
const ROLE_LABELS: Record<AuthUser['role'], string> = {
  student: '学生',
  teacher: '教师',
  admin: '管理员',
};

const ACCOUNT_STATUS_LABELS: Record<AuthUser['account_status'], string> = {
  active: '正常',
  pending: '待激活',
  disabled: '已停用',
};

export default function ProfilePage() {
  const { user } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);

  const { data: conversations, isLoading: conversationsLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => api.getConversations(),
  });
  const { data: assessmentStats, isLoading: statsLoading } = useQuery({
    queryKey: ['assessmentStats'],
    queryFn: () => api.getAssessmentStatistics(),
  });
  const { data: assessmentHistory, isLoading: historyLoading } = useQuery({
    queryKey: ['assessmentHistory'],
    queryFn: () => api.getAssessmentResults(),
  });

  // 个人信息来自 useAuth（本地即时可得），统计与历史来自接口。
  // 三处查询任一在加载中就只让数据区进入加载态，避免先闪一串 0 再跳成真实值。
  const isDataLoading = conversationsLoading || statsLoading || historyLoading;

  const conversationCount = conversations?.length ?? 0;
  const assessmentCount = assessmentStats?.total_assessments ?? 0;

  // 测评历史的时间轴进度线需要拿到 PageScroll 的内部滚动容器（window 不滚动）。
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <MainLayout>
      <PageScroll scrollRef={scrollRef}>
        <div className="mx-auto w-full max-w-5xl px-4 py-6">
          <PageEntrance>
            <PageHeader title="个人中心" description="查看您的个人信息和使用记录" />

            <div className="space-y-6">
              <EntrancePart delay={100}>
                {/*
                  「个人信息」卡此前是单列左对齐：卡片宽 1120px，内容只占左侧约 500px，
                  **右半整块是空白**。而 `User` 上的 `role` / `account_status` /
                  `department` / `grade` / `class_name` 一直都有值，却从未展示。
                  现在改成「左身份块 + 右资料格」，把空白换成真实信息。
                */}
                <GlassCard title="个人信息" hover={false} className="mb-6">
                  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)] lg:items-center lg:gap-8">
                    {/* 左：身份块 */}
                    <div className="flex items-center gap-4">
                      <Avatar name={user?.name} size="lg" icon={<User />} />
                      <div className="min-w-0">
                        <div className="truncate text-token-title-card font-medium text-foreground">
                          {user?.name || '未设置'}
                        </div>
                        <div className="truncate text-token-meta text-[color:var(--text-tertiary)]">
                          {user?.email || '未知'}
                        </div>
                      </div>
                    </div>

                    {/* 右：资料格（院系/年级/班级 为空时不占位） */}
                    <div className="grid gap-4 border-border/60 sm:grid-cols-2 lg:grid-cols-3 lg:border-l lg:pl-8">
                      <InfoItem
                        icon={Calendar}
                        label="注册时间"
                        value={formatDate(user?.created_at, 'date') || '未知'}
                      />
                      <InfoItem
                        icon={ShieldCheck}
                        label="账号角色"
                        value={user ? ROLE_LABELS[user.role] : '未知'}
                      />
                      <InfoItem
                        icon={Activity}
                        label="账号状态"
                        value={user ? ACCOUNT_STATUS_LABELS[user.account_status] : '未知'}
                      />
                      {user?.department ? (
                        <InfoItem icon={Building2} label="所属院系" value={user.department} />
                      ) : null}
                      {user?.grade ? (
                        <InfoItem icon={GraduationCap} label="年级" value={user.grade} />
                      ) : null}
                      {user?.class_name ? (
                        <InfoItem icon={Users} label="班级" value={user.class_name} />
                      ) : null}
                    </div>
                  </div>
                </GlassCard>
              </EntrancePart>

              {/* 「加载中 / 已加载」是同一位置的两态，走 StateSwap 而不是硬切：
                  否则 LoadingState 会直接消失、统计卡整块砸出来。 */}
              <StateSwap stateKey={isDataLoading ? 'profile-usage-loading' : 'profile-usage-content'}>
              {isDataLoading ? (
                <LoadingState text="正在加载使用记录…" />
              ) : (
                <>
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
                        <Timeline
                          scrollContainerRef={scrollRef}
                          entries={(assessmentHistory ?? []).map((record) => ({
                            id: record.id,
                            content: (
                              <div className={cn(
                                'group flex items-center justify-between rounded-[var(--radius-xl)] border border-border/60 bg-card/40 p-4 transition-[background-color,border-color,color,box-shadow,transform] motion-duration-normal motion-ease-out hover:bg-card/65 hover:border-border/80 hover:shadow-card-hover',
                                MOTION_FOUNDATION.css.hover.cardSubtle.className,
                                MOTION_FOUNDATION.css.hover.cardSubtle.hover,
                                MOTION_FOUNDATION.css.hover.cardSubtle.active,
                                MOTION_FOUNDATION.css.hover.cardSubtle.groupActive,
                              )}>
                                <div className="flex-1">
                                  <div className={cn(
                                    'font-semibold text-token-body-sm mb-1 group-hover:text-[color:var(--text-brand)] transition-colors',
                                    MOTION_FOUNDATION.css.hover.cardSubtle.groupActive,
                                  )}>{record.template_name}</div>
                                  <div className="text-token-meta text-muted-foreground uppercase tracking-wider font-medium">
                                    完成时间: {formatDate(record.completed_at, 'datetime')}
                                  </div>
                                </div>
                                <div className="text-right ml-4">
                                  <div className={cn(
                                    'text-token-display-metric-sm font-semibold text-foreground transition-colors',
                                    MOTION_FOUNDATION.css.hover.cardSubtle.groupActive,
                                  )}><AnimatedNumber value={record.total_score} /></div>
                                  <div
                                    className="text-token-meta px-2 py-0.5 rounded-full font-medium"
                                    style={getResultLevelBadgeStyle(record.severity)}
                                  >
                                    {record.result_level || '已评估'}
                                  </div>
                                </div>
                              </div>
                            ),
                          }))}
                        />
                      ) : (
                        <EmptyState icon={WarmNoteIcon} title="暂无测评记录" description="完成心理测评后记录将显示在这里" />
                      )}
                </GlassCard>
              </EntrancePart>
                </>
              )}
              </StateSwap>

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
      </PageScroll>

      <EditProfileDialog open={editOpen} onClose={() => setEditOpen(false)} />
      <ChangePasswordDialog open={pwOpen} onClose={() => setPwOpen(false)} />
    </MainLayout>
  );
}



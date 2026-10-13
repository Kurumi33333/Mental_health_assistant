import { Component, type ReactNode, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BarChart3, BookText, Mail, MoreHorizontal, Palette, Shield, Sparkles, UserRound } from 'lucide-react';
import { toast } from 'sonner';

import MainLayout from '@/components/layout/MainLayout';
import Header from '@/components/layout/Header';
import ConversationList from '@/components/chat/ConversationList';
import ChatItem from '@/components/chat/ChatItem';
import { MarkdownRenderer } from '@/components/chat/MarkdownRenderer';
import { AnalyticsFilters } from '@/components/analytics/AnalyticsFilters';
import { StatsCards } from '@/components/analytics/StatsCards';
import { TrendLineChart } from '@/components/analytics/TrendLineChart';
import { AssessmentCard } from '@/components/assessment/AssessmentCard';
import { AssessmentInfoBadges } from '@/components/assessment/AssessmentInfoBadges';
import { ActionCard, Dropdown, GlassCard, GlassCardInteractive, InfoItem, PageEntrance, PageHeader, StatCard, TooltipBox, TooltipDataRow, TooltipTitle, PageScroll } from '@/components/common';
import { Button } from '@/components/ui/button';
import { StatefulButton, type StatefulButtonStatus } from '@/components/ui/stateful-button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AppTooltip } from '@/components/ui/tooltip';
import { TOKENS } from '@/generated/tokens';
import type { Conversation } from '@/types/chat';
import type { LevelDistribution, StatisticsOverview, TrendDataPoint } from '@/types/analytics';

type TokenSectionKey = keyof typeof TOKENS;
type PreviewPageKey = 'auth' | 'chat' | 'assessment' | 'analytics' | 'profile' | 'admin' | 'teacher' | 'shared';
type PreviewLayerKey = 'palette' | 'components';

interface TokenRow {
  id: string;
  index: number;
  key: string;
  value: string;
  cssVar: string;
  group: string;
  preview: string | null;
  note: string;
}

interface ComponentInventoryItem {
  id: string;
  name: string;
  path: string;
  exports: string[];
  pageKeys: PreviewPageKey[];
}

interface ComponentShowcase {
  id: string;
  page: PreviewPageKey;
  title: string;
  modulePath: string;
  annotation: string;
  tokens: string[];
  relatedModules?: string[];
  render: () => ReactNode;
}

const SECTION_META: Record<TokenSectionKey, { label: string; prefix: string }> = {
  shared: { label: 'Shared', prefix: 'S' },
  light: { label: 'Light', prefix: 'L' },
};

const PAGE_META: Record<PreviewPageKey, { label: string; route: string; description: string }> = {
  auth: {
    label: 'AuthPage',
    route: '/auth/login',
    description: '登录与注册相关组件',
  },
  chat: {
    label: 'ChatPage',
    route: '/chat',
    description: '聊天域组件与交互容器',
  },
  assessment: {
    label: 'AssessmentListPage',
    route: '/assessment',
    description: '量表卡片与测评展示组件',
  },
  analytics: {
    label: 'AnalyticsPage',
    route: '/analytics',
    description: '图表、筛选、统计展示组件',
  },
  profile: {
    label: 'ProfilePage',
    route: '/profile',
    description: '个人信息与状态组件',
  },
  admin: {
    label: 'AdminPage',
    route: '/admin',
    description: '管理员后台可复用组件',
  },
  teacher: {
    label: 'TeacherPage',
    route: '/teacher',
    description: '教师侧管理组件',
  },
  shared: {
    label: 'Shared Base',
    route: 'cross-page',
    description: '跨页面基础 UI、布局、通用组件',
  },
};

const PAGE_SHARED_DEPENDENCIES: Record<Exclude<PreviewPageKey, 'shared'>, string[]> = {
  auth: [
    '../../pages/auth/AuthPage.tsx',
    '../../components/ui/button.tsx',
    '../../components/ui/input.tsx',
    '../../components/ui/label.tsx',
    '../../components/ui/dialog.tsx',
    '../../components/ErrorBoundary.tsx',
  ],
  chat: [
    '../../components/layout/Header.tsx',
    '../../components/layout/MainLayout.tsx',
    '../../components/ui/AnimatedMount.tsx',
    '../../components/ui/ConfirmDialog.tsx',
    '../../components/ui/Typography.tsx',
    '../../components/ui/input.tsx',
    '../../components/ui/button.tsx',
    '../../components/ui/scroll-area.tsx',
    '../../components/common/LoadingState.tsx',
  ],
  assessment: [
    '../../components/ui/button.tsx',
    '../../components/common/GlassCard.tsx',
    '../../components/common/PageHeader.tsx',
    '../../components/common/LoadingState.tsx',
  ],
  analytics: [
    '../../components/ui/card.tsx',
    '../../components/ui/select.tsx',
    '../../components/ui/button.tsx',
    '../../components/common/TooltipBox.tsx',
    '../../components/common/StatCard.tsx',
  ],
  profile: [
    '../../components/common/PageHeader.tsx',
    '../../components/common/InfoItem.tsx',
    '../../components/common/StatCard.tsx',
    '../../components/common/GlassCard.tsx',
    '../../components/common/EmptyState.tsx',
    '../../components/common/LoadingState.tsx',
  ],
  admin: [
    '../../components/common/PageHeader.tsx',
    '../../components/common/GlassCard.tsx',
    '../../components/common/ActionCard.tsx',
    '../../components/common/ActionDropdown.tsx',
    '../../components/common/EmptyState.tsx',
    '../../components/ui/button.tsx',
    '../../components/ui/input.tsx',
    '../../components/ui/label.tsx',
    '../../components/ui/select.tsx',
  ],
  teacher: [
    '../../components/common/PageHeader.tsx',
    '../../components/common/GlassCard.tsx',
    '../../components/common/EmptyState.tsx',
    '../../components/common/StatCard.tsx',
    '../../components/ui/button.tsx',
  ],
};

const PAGE_TOKEN_HINTS: Record<PreviewPageKey, string[]> = {
  auth: ['primary', 'ring', 'input', 'radius', 'glass', 'surface', 'text'],
  chat: ['chat', 'msg', 'sidebar', 'bubble', 'text', 'bg', 'radius'],
  assessment: ['severity', 'interaction', 'card', 'radius', 'space', 'shadow', 'text'],
  analytics: ['severity', 'chart', 'shadow', 'radius', 'space', 'text', 'surface'],
  profile: ['card', 'text', 'radius', 'shadow', 'space', 'surface'],
  admin: ['surface', 'interaction', 'radius', 'shadow', 'text', 'glass'],
  teacher: ['surface', 'interaction', 'radius', 'shadow', 'text', 'glass'],
  shared: [''],
};

const HSL_TRIPLET_PATTERN = /^-?\d+(\.\d+)?\s+-?\d+(\.\d+)?%\s+-?\d+(\.\d+)?%$/;
const COMPONENT_MODULES = import.meta.glob('../../components/**/*.tsx', { eager: true }) as Record<string, Record<string, unknown>>;

const MOCK_CONVERSATIONS: Conversation[] = [
  {
    id: 101,
    user_id: 1,
    title: '最近睡眠质量不太好',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
  },
  {
    id: 102,
    user_id: 1,
    title: '工作压力与情绪管理',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 29).toISOString(),
  },
  {
    id: 103,
    user_id: 1,
    title: '如何建立稳定作息',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 80).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 76).toISOString(),
  },
];

const buildMockTrendData = (): TrendDataPoint[] => {
  const templates = [
    { name: 'PHQ-9', category: 'depression' },
    { name: 'GAD-7', category: 'anxiety' },
  ];

  return Array.from({ length: 10 }).flatMap((_, idx) => {
    const date = new Date();
    date.setDate(date.getDate() - (9 - idx) * 3);
    const dateText = date.toISOString().slice(0, 10);
    return templates.map((template, templateIndex) => ({
      date: dateText,
      score: 35 + idx * 4 + templateIndex * 7,
      level: null,
      template_name: template.name,
      category: template.category,
    }));
  });
};

const MOCK_TREND_DATA = buildMockTrendData();
const MOCK_OVERVIEW: StatisticsOverview = {
  total_count: 42,
  average_score: 52,
  latest_score: 58,
  latest_date: new Date().toISOString().slice(0, 10),
  frequency_per_week: 2.6,
};
const MOCK_LEVEL_DISTRIBUTION: LevelDistribution[] = [
  { level: '低风险', severity: 'minimal', count: 18, percentage: 42.9 },
  { level: '轻度焦虑', severity: 'mild', count: 14, percentage: 33.3 },
  { level: '中度', severity: 'moderate', count: 7, percentage: 16.7 },
  { level: '重度', severity: 'severe', count: 3, percentage: 7.1 },
];

function getTokenGroup(tokenName: string): string {
  const parts = tokenName.split('-');
  if (parts[0] === 'design' && parts[1] === 'colors') return 'design-colors';
  if (parts[0] === 'motion') return 'motion';
  if (parts[0] === 'semantic') return 'semantic';
  if (parts[0] === 'surface') return 'surface';
  if (parts[0] === 'chat') return 'chat';
  if (parts[0] === 'shadow') return 'shadow';
  if (parts[0] === 'radius') return 'radius';
  if (parts[0] === 'space') return 'space';
  if (parts[0] === 'interaction') return 'interaction';
  if (parts[0] === 'palette') return 'palette';
  if (parts[0] === 'text') return 'text';
  if (parts[0] === 'severity') return 'severity';
  if (parts[0] === 'meta') return 'meta';
  if (parts[0] === 'font') return 'font';
  return parts[0];
}

function resolveColorPreview(rawValue: string): string | null {
  const value = rawValue.trim();
  if (value.startsWith('#') || value.startsWith('rgb(') || value.startsWith('rgba(') || value.startsWith('hsl(') || value.startsWith('hsla(')) {
    return value;
  }
  if (HSL_TRIPLET_PATTERN.test(value)) {
    return `hsl(${value})`;
  }
  return null;
}

function getTokenNote(tokenName: string, group: string): string {
  if (tokenName.includes('primary-foreground')) return '主按钮/主色块上的反色文字';
  if (tokenName.includes('primary')) return '品牌主色与核心 CTA 强调';
  if (tokenName.includes('secondary')) return '次级容器与弱化交互背景';
  if (tokenName.includes('muted')) return '低对比度背景或弱提示文本';
  if (tokenName.includes('foreground')) return '主阅读文本颜色';
  if (tokenName.includes('background')) return '页面或模块主背景';
  if (tokenName.includes('border')) return '边框与分割线层级';
  if (tokenName.includes('input')) return '输入控件边框/容器';
  if (tokenName.includes('ring')) return 'focus-visible 焦点环';
  if (tokenName.includes('destructive') || tokenName.includes('alert') || tokenName.includes('high')) return '高风险/危险操作语义色';
  if (tokenName.includes('safe') || tokenName.includes('low')) return '安全或低风险状态语义色';
  if (tokenName.includes('crisis') || tokenName.includes('severity')) return '风险等级映射颜色';
  if (tokenName.includes('sidebar')) return '聊天侧栏背景与激活态';
  if (tokenName.includes('msg') || tokenName.includes('bubble')) return '聊天消息气泡前景/背景';
  if (tokenName.includes('glass')) return '玻璃态容器协议参数';
  if (tokenName.includes('surface') || tokenName.includes('card')) return '卡片/表面层级颜色';
  if (tokenName.includes('shadow')) return '阴影层级变量（非字面量）';
  if (tokenName.includes('radius')) return '圆角尺度系统（sm~pill）';
  if (tokenName.includes('space')) return '间距尺度系统';
  if (tokenName.includes('motion') || tokenName.includes('duration') || tokenName.includes('ease')) return '统一动效时长与缓动';
  if (tokenName.startsWith('palette-')) return '基础色板原子色（供语义 token 映射）';

  switch (group) {
    case 'semantic':
      return '语义 token：优先用于业务样式消费';
    case 'chat':
      return '聊天域 token：消息、侧栏、输入等专用';
    case 'palette':
      return '基础色板：建议通过语义层间接使用';
    case 'shadow':
      return '阴影 token：统一层级，不用 shadow 字面量';
    case 'radius':
      return '圆角 token：统一组件圆角档位';
    case 'space':
      return '间距 token：统一布局与内边距';
    default:
      return '通用设计 token';
  }
}

function buildTokenRows(section: TokenSectionKey): TokenRow[] {
  const tokenEntries = Object.entries(TOKENS[section]);
  const prefix = SECTION_META[section].prefix;

  return tokenEntries.map(([key, value], idx) => ({
    id: `${prefix}-${String(idx + 1).padStart(3, '0')}`,
    index: idx + 1,
    key,
    value: String(value),
    cssVar: `--${key}`,
    group: getTokenGroup(key),
    preview: resolveColorPreview(String(value)),
    note: getTokenNote(key, getTokenGroup(key)),
  }));
}

function inferPageKeysByPath(path: string): PreviewPageKey[] {
  const keys = new Set<PreviewPageKey>();

  if (path.includes('/chat/')) keys.add('chat');
  if (path.includes('/assessment/')) keys.add('assessment');
  if (path.includes('/analytics/')) keys.add('analytics');
  if (path.includes('/ui/') || path.includes('/common/') || path.includes('/layout/') || path.endsWith('/ErrorBoundary.tsx')) {
    keys.add('shared');
  }

  (Object.keys(PAGE_SHARED_DEPENDENCIES) as Array<Exclude<PreviewPageKey, 'shared'>>).forEach((pageKey) => {
    if (PAGE_SHARED_DEPENDENCIES[pageKey].includes(path)) {
      keys.add(pageKey);
    }
  });

  if (keys.size === 0) {
    keys.add('shared');
  }

  return [...keys];
}

interface DemoBoundaryProps {
  children: ReactNode;
}

interface DemoBoundaryState {
  hasError: boolean;
}

class DemoBoundary extends Component<DemoBoundaryProps, DemoBoundaryState> {
  state: DemoBoundaryState = { hasError: false };

  static getDerivedStateFromError(): DemoBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/30 px-3 py-4 text-token-meta text-[color:var(--text-tertiary)]">
          当前组件依赖运行时上下文，预览页已加载模块并展示清单，可在对应页面查看实时交互。
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * StatefulButton 的交互演示。
 *
 * ⚠️ 必须定义在**模块作用域**：若把这段 JSX 直接写进 `render: () => …` 里，
 * 每次重渲染都会产生一个新的组件类型，React 会卸载重建、内部状态被清空。
 */
function StatefulButtonDemo() {
  const [status, setStatus] = useState<StatefulButtonStatus>('idle');

  return (
    <div className="flex flex-wrap items-center gap-3">
      <StatefulButton
        variant="cta"
        status={status}
        loadingText="处理中…"
        successText="已完成"
        onClick={() => {
          setStatus('loading');
          window.setTimeout(() => setStatus('success'), 1200);
          window.setTimeout(() => setStatus('idle'), 2800);
        }}
      >
        点击体验
      </StatefulButton>
      <span className="text-token-meta text-[color:var(--text-tertiary)]">当前状态：{status}</span>
    </div>
  );
}

const COMPONENT_SHOWCASES: ComponentShowcase[] = [
  {
    id: 'AUTH-001',
    page: 'auth',
    title: '登录页容器与表单原语',
    modulePath: '../../pages/auth/AuthPage.tsx',
    relatedModules: ['../../components/ui/input.tsx', '../../components/ui/button.tsx', '../../components/ui/label.tsx'],
    annotation: '注释：展示 Auth 页面常用容器、输入与按钮组合，背景与表单层次全部来自 token。',
    tokens: ['bg-background', 'glass-bg', 'radius-md', 'interaction-button-height-md'],
    render: () => (
      <div className="overflow-hidden rounded-[var(--radius-xl)] border border-border/70 bg-background">
          <div className="mx-auto my-8 w-full max-w-sm rounded-[var(--radius-xl)] border border-border/70 bg-[color:var(--bg-elevated)]/46 p-4 backdrop-blur-sm">
            <div className="space-y-2">
              <Label htmlFor="preview-auth-email">邮箱</Label>
              <Input id="preview-auth-email" value="admin@example.com" readOnly />
            </div>
            <div className="mt-3 space-y-2">
              <Label htmlFor="preview-auth-password">密码</Label>
              <Input id="preview-auth-password" type="password" value="********" readOnly />
            </div>
            <Button className="mt-4 w-full">登录</Button>
          </div>
      </div>
    ),
  },
  {
    id: 'CHAT-001',
    page: 'chat',
    title: '会话侧栏列表',
    modulePath: '../../components/chat/ConversationList.tsx',
    relatedModules: ['../../components/chat/ChatItem.tsx', '../../components/layout/Header.tsx'],
    annotation: '注释：会话分组、搜索、操作按钮等在同一列表中统一渲染。',
    tokens: ['sidebar-bg', 'sidebar-active', 'radius-md', 'shadow-card'],
    render: () => (
      <div className="h-[420px] overflow-hidden rounded-[var(--radius-xl)] border border-border/70">
        <ConversationList
          conversations={MOCK_CONVERSATIONS}
          isLoading={false}
          currentConversation={MOCK_CONVERSATIONS[0]}
          onSelectConversation={() => {}}
          onCreateConversation={() => {}}
          onDeleteConversation={async () => {}}
          onRenameConversation={async () => {}}
          onPinConversation={() => {}}
        />
      </div>
    ),
  },
  {
    id: 'CHAT-002',
    page: 'chat',
    title: '消息卡片与 Markdown 渲染',
    modulePath: '../../components/chat/MarkdownRenderer.tsx',
    relatedModules: ['../../components/chat/ChatItem.tsx'],
    annotation: '注释：预览聊天内容排版、链接与标题层级，以及会话条目的交互外观。',
    tokens: ['--text-primary', 'text-tertiary', 'radius-lg', 'motion-duration-normal'],
    render: () => (
      <div className="space-y-3">
        <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/32 p-3">
          <MarkdownRenderer
            content={[
              '### 情绪自检建议',
              '- 最近三天睡眠质量如何？',
              '- 今天是否完成了轻量运动？',
              '- 当前压力来源是否可拆分？',
            ].join('\n')}
          />
        </div>
        <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/32 p-2">
            <ChatItem
              id={999}
              title="模拟会话条目"
              timestamp={new Date().toISOString()}
              isActive
              onClick={() => { toast.message('设计预览模式下不会进入真实会话'); }}
              onDelete={async () => { toast.message('设计预览模式下不会执行删除'); }}
              onRename={async () => { toast.message('设计预览模式下不会执行重命名'); }}
            />
        </div>
      </div>
    ),
  },
  {
    id: 'ASSESS-001',
    page: 'assessment',
    title: '量表卡片',
    modulePath: '../../components/assessment/AssessmentCard.tsx',
    relatedModules: ['../../components/assessment/AssessmentInfoBadges.tsx'],
    annotation: '注释：量表卡片、信息徽章和主操作按钮均按统一玻璃卡协议输出。',
    tokens: ['radius-xl', 'shadow-card', 'interaction-button-height-md', '--text-secondary'],
    render: () => (
      <div className="grid gap-3 md:grid-cols-2">
        <AssessmentCard
          id={1}
          title="GAD-7 焦虑自评"
          description="用于快速评估近期焦虑水平，帮助识别变化趋势。"
          category="anxiety"
          questionCount={7}
          duration="约 2 分钟"
          categoryIcon="🧠"
          onStart={() => {}}
        />
        <Card className="p-4">
          <CardHeader className="p-0">
            <CardTitle className="text-token-body-sm">徽章预览</CardTitle>
          </CardHeader>
          <CardContent className="p-0 pt-4">
            <AssessmentInfoBadges duration="约 3 分钟" questionCount={12} />
            <Progress value={65} />
          </CardContent>
        </Card>
      </div>
    ),
  },
  {
    id: 'ANLY-001',
    page: 'analytics',
    title: '筛选器 + 图表卡片',
    modulePath: '../../components/analytics/AnalyticsFilters.tsx',
    relatedModules: ['../../components/analytics/StatsCards.tsx', '../../components/analytics/TrendLineChart.tsx'],
    annotation: '注释：筛选控件、统计卡片与趋势图共享同一图表域样式契约。',
    tokens: ['shadow-card', 'radius-lg', 'motion-duration-fast', '--text-primary'],
    render: () => (
      <div className="space-y-4">
        <AnalyticsFilters selectedDays={30} selectedCategory="all" onDaysChange={() => {}} onCategoryChange={() => {}} />
        <StatsCards
          data={MOCK_OVERVIEW}
          trendData={MOCK_TREND_DATA}
          selectedDays={30}
          levelDistribution={MOCK_LEVEL_DISTRIBUTION}
        />
        <TrendLineChart data={MOCK_TREND_DATA} />
      </div>
    ),
  },
  {
    id: 'PROFILE-001',
    page: 'profile',
    title: '个人信息与统计',
    modulePath: '../../components/common/InfoItem.tsx',
    relatedModules: ['../../components/common/StatCard.tsx'],
    annotation: '注释：信息项与统计卡组合是个人中心主视图的统一结构。',
    tokens: ['radius-lg', 'shadow-card', '--text-primary', 'text-tertiary'],
    render: () => (
      <div className="grid gap-3 lg:grid-cols-2">
        <Card className="p-4">
          <CardHeader className="p-0">
            <CardTitle className="text-token-body-sm">信息项</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-0 pt-4">
            <InfoItem icon={UserRound} label="用户名" value="Admin" />
            <InfoItem icon={Mail} label="邮箱" value="admin@example.com" />
          </CardContent>
        </Card>
        <StatCard
          icon={BarChart3}
          title="最近测评"
          description="近一周完成次数"
          value={6}
          subtitle="保持稳定节奏"
        />
      </div>
    ),
  },
  {
    id: 'ADMIN-001',
    page: 'admin',
    title: '管理操作卡与菜单',
    modulePath: '../../components/common/ActionCard.tsx',
    relatedModules: ['../../components/common/ActionDropdown.tsx', '../../components/common/PageHeader.tsx'],
    annotation: '注释：管理入口组件统一复用 ActionCard 与 Dropdown，减少页面分叉样式。',
    tokens: ['radius-lg', 'shadow-action-card-hover', 'motion-duration-normal', 'glass-bg'],
    render: () => (
      <div className="space-y-3">
        <PageHeader title="管理员动作区" description="统一操作入口预览" className="mb-0" />
        <div className="grid gap-3 md:grid-cols-2">
          <ActionCard icon={<Shield />} label="权限管理" />
          <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/32 p-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="text-token-body-sm text-[color:var(--text-primary)]">快速操作</div>
              <Dropdown
                triggerTitle="更多操作"
                items={[
                  { id: 'grant', label: '授予权限', onClick: () => {}, icon: Sparkles },
                  { id: 'reset', label: '重置密码', onClick: () => {}, icon: BookText },
                ]}
                triggerClassName="btn-ghost-icon"
              />
            </div>
            <Textarea value="管理说明文档片段..." readOnly />
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'TEACHER-001',
    page: 'teacher',
    title: '教师端概览卡',
    modulePath: '../../components/common/GlassCard.tsx',
    relatedModules: ['../../components/ui/select.tsx'],
    annotation: '注释：教师端常用筛选和概览容器与管理端共用同一视觉协议。',
    tokens: ['glass-bg', 'radius-xl', 'shadow-card', '--text-secondary'],
    render: () => (
      <GlassCard title="班级风险概览" description="示例：教师端筛选与概览面板" hover={false}>
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <Select defaultValue="class-a">
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="class-a">高一 A 班</SelectItem>
                <SelectItem value="class-b">高一 B 班</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline">导出班级报告</Button>
          </div>
          <Progress value={72} />
        </div>
      </GlassCard>
    ),
  },
  {
    id: 'SHARED-001',
    page: 'shared',
    title: '基础 UI 组件集',
    modulePath: '../../components/ui/button.tsx',
    relatedModules: ['../../components/ui/input.tsx', '../../components/ui/textarea.tsx', '../../components/ui/card.tsx'],
    annotation: '注释：跨页基础原语，所有业务组件都应优先复用这一层。',
    tokens: ['interaction-button-height-md', 'semantic-input', 'radius-md', 'shadow-card'],
    render: () => (
      <Card className="p-4">
        <CardHeader className="p-0">
          <CardTitle className="text-token-body-sm">基础原语组合</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 p-0 pt-4">
          <div className="flex flex-wrap gap-2">
            <Button>默认按钮</Button>
            <Button variant="outline">次级按钮</Button>
            <Button variant="cta">主操作</Button>
            <Button size="icon" variant="iconGhost">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </div>
          <Input placeholder="输入框示例" />
          <Textarea placeholder="文本域示例" />
        </CardContent>
      </Card>
    ),
  },
  {
    id: 'SHARED-002',
    page: 'shared',
    title: 'Tooltip 与布局组件',
    modulePath: '../../components/common/TooltipBox.tsx',
    relatedModules: ['../../components/layout/Header.tsx'],
    annotation: '注释：统一提示样式与页面头部结构，保证跨页面一致。',
    tokens: ['shadow-tooltip', 'radius-md', '--text-primary', 'text-tertiary'],
    render: () => (
      <div className="space-y-3">
        <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/32 p-2">
          <Header />
        </div>
        <TooltipBox className="max-w-sm">
          <TooltipTitle title="风险分层提示" />
          <TooltipDataRow label="高风险人数" value="3" highlight />
          <TooltipDataRow label="中风险人数" value="8" />
        </TooltipBox>
      </div>
    ),
  },
  {
    id: 'SHARED-003',
    page: 'shared',
    title: '卡片交互升级对比',
    modulePath: '../../components/common/GlassCardInteractive.tsx',
    relatedModules: ['../../components/common/GlassCard.tsx'],
    annotation:
      '注释：卡片 hover 的两级规范。容器卡只抬阴影不位移；可点击卡才位移 + 边框提亮，避免暗示可点击。',
    tokens: ['radius-xl', 'shadow-card-hover', 'border-emphasis', '--text-secondary'],
    render: () => (
      <div className="grid gap-4 md:grid-cols-2">
        <GlassCard title="GlassCard（容器卡）" description="hover 只抬阴影，不位移">
          <p className="text-token-body-sm leading-relaxed text-[color:var(--text-secondary)]">
            适合展示型容器：鼠标移入只有阴影抬升，没有位移，不会误导用户以为可以点击。
          </p>
        </GlassCard>
        <GlassCardInteractive
          title="GlassCardInteractive（可点击卡）"
          description="2px 位移 + 阴影抬升 + 边框提亮"
          ariaLabel="交互增强卡片示例"
          onClick={() => toast('交互增强卡片：点击反馈正常')}
        >
          <p className="text-token-body-sm leading-relaxed text-[color:var(--text-secondary)]">
            适合可点击卡片：上移 2px + 阴影抬升 + 边框提亮；Tab 聚焦显示 inset 焦点环；减少动效偏好下位移被中和。
          </p>
        </GlassCardInteractive>
      </div>
    ),
  },
  {
    id: 'SHARED-004',
    page: 'shared',
    title: '按钮异步状态机',
    modulePath: '../../components/ui/stateful-button.tsx',
    relatedModules: ['../../components/ui/button.tsx'],
    annotation:
      '注释：状态由外部驱动（idle / loading / success），不是点击后内部 await。busy 态保持不透明 —— 它不等于「不可用」，状态交给 spinner + 文案 + aria-busy 传达。',
    tokens: ['radius-md', 'shadow-card-hover', '--text-tertiary'],
    render: () => (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <StatefulButton variant="cta" status="idle">
            提交
          </StatefulButton>
          <StatefulButton variant="cta" status="loading" loadingText="提交中…">
            提交
          </StatefulButton>
          <StatefulButton variant="cta" status="success" successText="已提交">
            提交
          </StatefulButton>
        </div>
        <StatefulButtonDemo />
        <p className="text-token-body-sm leading-relaxed text-[color:var(--text-secondary)]">
          三态从左到右依次为 idle / loading / success。图标继承按钮自身的 currentColor，
          因此任意 variant 都能直接用；「减少动效」偏好下宽度补间被去掉，只保留透明度过渡。
        </p>
      </div>
    ),
  },
];

export default function DesignSystemPreviewPage() {
  const [activeSection, setActiveSection] = useState<TokenSectionKey>('shared');
  const [activePage, setActivePage] = useState<PreviewPageKey>('chat');
  const [activeLayer, setActiveLayer] = useState<PreviewLayerKey>('components');
  const [tokenSearchKeyword, setTokenSearchKeyword] = useState('');
  const [componentSearchKeyword, setComponentSearchKeyword] = useState('');

  const sectionRows = useMemo(() => buildTokenRows(activeSection), [activeSection]);

  const componentInventory = useMemo<ComponentInventoryItem[]>(
    () =>
      Object.entries(COMPONENT_MODULES)
        .map(([path, moduleValue], index) => {
          const segment = path.split('/').pop() ?? path;
          const name = segment.replace('.tsx', '');
          const exports = Object.keys(moduleValue).filter((key) => key !== '__esModule').sort((a, b) => a.localeCompare(b));

          return {
            id: `CMP-${String(index + 1).padStart(3, '0')}`,
            name,
            path,
            exports,
            pageKeys: inferPageKeysByPath(path),
          };
        })
        .sort((a, b) => a.path.localeCompare(b.path)),
    []
  );

  const pageComponentCountMap = useMemo(() => {
    const countMap = {} as Record<PreviewPageKey, number>;
    (Object.keys(PAGE_META) as PreviewPageKey[]).forEach((key) => {
      countMap[key] = componentInventory.filter((item) => item.pageKeys.includes(key)).length;
    });
    return countMap;
  }, [componentInventory]);

  const filteredInventory = useMemo(() => {
    const keyword = componentSearchKeyword.trim().toLowerCase();
    return componentInventory.filter((item) => {
      if (!item.pageKeys.includes(activePage)) return false;
      if (!keyword) return true;
      return (
        item.name.toLowerCase().includes(keyword) ||
        item.path.toLowerCase().includes(keyword) ||
        item.exports.some((exportName) => exportName.toLowerCase().includes(keyword))
      );
    });
  }, [activePage, componentInventory, componentSearchKeyword]);

  const pageShowcases = useMemo(() => COMPONENT_SHOWCASES.filter((showcase) => showcase.page === activePage), [activePage]);
  const filteredShowcases = useMemo(() => {
    const keyword = componentSearchKeyword.trim().toLowerCase();
    if (!keyword) return pageShowcases;
    return pageShowcases.filter(
      (showcase) =>
        showcase.title.toLowerCase().includes(keyword) ||
        showcase.annotation.toLowerCase().includes(keyword) ||
        showcase.id.toLowerCase().includes(keyword) ||
        showcase.modulePath.toLowerCase().includes(keyword)
    );
  }, [componentSearchKeyword, pageShowcases]);

  const scopedSectionRows = useMemo(() => {
    if (activePage === 'shared') return sectionRows;
    const hints = PAGE_TOKEN_HINTS[activePage];
    const rows = sectionRows.filter((row) => hints.some((hint) => row.key.includes(hint) || row.group.includes(hint)));
    return rows.length > 0 ? rows : sectionRows;
  }, [activePage, sectionRows]);

  const filteredTokenRows = useMemo(() => {
    if (!tokenSearchKeyword.trim()) return scopedSectionRows;
    const keyword = tokenSearchKeyword.trim().toLowerCase();
    return scopedSectionRows.filter(
      (row) =>
        row.key.toLowerCase().includes(keyword) ||
        row.value.toLowerCase().includes(keyword) ||
        row.group.toLowerCase().includes(keyword) ||
        row.note.toLowerCase().includes(keyword)
    );
  }, [scopedSectionRows, tokenSearchKeyword]);

  const groupedTokenRows = useMemo(() => {
    const grouped: Record<string, TokenRow[]> = {};
    filteredTokenRows.forEach((row) => {
      if (!grouped[row.group]) grouped[row.group] = [];
      grouped[row.group].push(row);
    });
    return Object.entries(grouped).sort(([groupA], [groupB]) => groupA.localeCompare(groupB));
  }, [filteredTokenRows]);

  const sharedRadiusRows = useMemo(() => buildTokenRows('shared').filter((row) => row.group === 'radius'), []);
  const sharedSpaceRows = useMemo(() => buildTokenRows('shared').filter((row) => row.group === 'space'), []);
  const activePageMeta = PAGE_META[activePage];

  return (
    <MainLayout>
      <PageScroll>
        <div className="mx-auto w-full max-w-7xl px-4 py-6">
          {/* flex/gap 放在 PageEntrance 上：它渲染的是 w-full 容器 div，
              留在外层的话 gap 会因为多了一层而失效。 */}
          <PageEntrance className="flex flex-col gap-6">
          <PageHeader
            title="Design System Preview"
            description="基于 Style Dictionary Token 的全组件加载、分页面分类预览与样式调试台（Admin）"
          />

          <div className="flex flex-wrap items-center gap-3">
            <Button asChild variant="outline" className="rounded-[var(--radius-pill)]">
              <Link to="/admin">
                <ArrowLeft className="mr-2 h-4 w-4" />
                返回管理员中心
              </Link>
            </Button>
            <div className="rounded-[var(--radius-pill)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-1.5 text-token-meta text-[color:var(--text-tertiary)]">
              已加载组件模块：{componentInventory.length}
            </div>
            <div className="rounded-[var(--radius-pill)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-1.5 text-token-meta text-[color:var(--text-tertiary)]">
              Token 总数：{sectionRows.length}
            </div>
          </div>

          <GlassCard title="分类导航" description="一级：Page；二级：配色 / 组件。下方内容仅渲染当前分类。" hover={false}>
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="text-token-meta text-[color:var(--text-tertiary)]">一级分类 · Page</div>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(PAGE_META) as PreviewPageKey[]).map((pageKey) => (
                    <Button
                      key={pageKey}
                      type="button"
                      variant={activePage === pageKey ? 'default' : 'outline'}
                      className="rounded-[var(--radius-pill)]"
                      onClick={() => setActivePage(pageKey)}
                    >
                      {PAGE_META[pageKey].label}
                      <span className="ml-1.5 text-token-meta opacity-80">{pageComponentCountMap[pageKey]}</span>
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-token-meta text-[color:var(--text-tertiary)]">二级分类 · 内容域</div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant={activeLayer === 'components' ? 'default' : 'outline'}
                    className="rounded-[var(--radius-pill)]"
                    onClick={() => setActiveLayer('components')}
                  >
                    组件
                  </Button>
                  <Button
                    type="button"
                    variant={activeLayer === 'palette' ? 'default' : 'outline'}
                    className="rounded-[var(--radius-pill)]"
                    onClick={() => setActiveLayer('palette')}
                  >
                    <Palette className="mr-1.5 h-4 w-4" />
                    配色
                  </Button>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                <div className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-2 text-token-meta text-[color:var(--text-secondary)]">
                  当前页面：<span className="font-medium text-[color:var(--text-primary)]">{activePageMeta.label}</span>
                </div>
                <div className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-2 text-token-meta text-[color:var(--text-secondary)]">
                  路由：<span className="font-mono text-[color:var(--text-primary)]">{activePageMeta.route}</span>
                </div>
                <div className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-2 text-token-meta text-[color:var(--text-secondary)]">
                  当前内容：<span className="font-medium text-[color:var(--text-primary)]">{activeLayer === 'components' ? '组件预览' : '配色目录'}</span>
                </div>
              </div>
            </div>
          </GlassCard>

          {activeLayer === 'components' ? (
            <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
              <GlassCard
                title={`${activePageMeta.label} · 组件预览`}
                description="可直接渲染的组件示例。使用搜索可同时过滤示例与模块索引。"
                hover={false}
              >
                <div className="space-y-4">
                  <Input
                    value={componentSearchKeyword}
                    onChange={(event) => setComponentSearchKeyword(event.target.value)}
                    placeholder="搜索组件示例 / 模块路径 / 注释"
                    className="rounded-[var(--radius-md)]"
                  />

                  {filteredShowcases.length === 0 ? (
                    <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/30 px-3 py-8 text-center text-token-body-sm text-[color:var(--text-tertiary)]">
                      当前筛选下暂无可渲染示例。
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredShowcases.map((showcase) => (
                        <div key={showcase.id} className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/30 p-3">
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <div className="text-token-body-sm font-semibold text-[color:var(--text-primary)]">
                              {showcase.id} · {showcase.title}
                            </div>
                            <div className="rounded-[var(--radius-pill)] border border-border/65 px-2 py-0.5 text-token-meta text-[color:var(--text-tertiary)]">
                              {showcase.modulePath.replace('../../components/', '')}
                            </div>
                          </div>

                          <div className="mb-2 rounded-[var(--radius-md)] border border-border/65 bg-[color:var(--bg-surface)]/68 p-2">
                            <DemoBoundary>{showcase.render()}</DemoBoundary>
                          </div>

                          <details className="rounded-[var(--radius-md)] border border-border/65 bg-[color:var(--bg-surface)]/55 px-2 py-1.5">
                            <summary className="cursor-pointer text-token-meta text-[color:var(--text-secondary)]">说明与 Token</summary>
                            <div className="mt-2 text-token-meta text-[color:var(--text-secondary)]">{showcase.annotation}</div>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {showcase.tokens.map((token) => (
                                <span
                                  key={`${showcase.id}-${token}`}
                                  className="rounded-[var(--radius-pill)] border border-border/65 bg-[color:var(--bg-elevated)]/58 px-2 py-0.5 font-mono text-token-meta text-[color:var(--text-tertiary)]"
                                >
                                  {token}
                                </span>
                              ))}
                            </div>
                          </details>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </GlassCard>

              <GlassCard title="模块索引" description={`按 ${activePageMeta.label} 过滤 · 共 ${filteredInventory.length} 个`} hover={false}>
                <div className="space-y-2">
                  <div className="grid grid-cols-[110px_minmax(0,1fr)_90px] gap-2 rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-2 py-2 text-token-meta font-semibold text-[color:var(--text-secondary)]">
                    <div>组件</div>
                    <div>模块路径</div>
                    <div className="text-right">导出数</div>
                  </div>

                  <div className="max-h-[50rem] space-y-1.5 overflow-y-auto pr-1">
                    {filteredInventory.length === 0 ? (
                      <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/30 px-3 py-6 text-center text-token-body-sm text-[color:var(--text-tertiary)]">
                        未找到匹配组件。
                      </div>
                    ) : (
                      filteredInventory.map((item) => (
                        <div
                          key={item.path}
                          className="grid grid-cols-[110px_minmax(0,1fr)_90px] items-center gap-2 rounded-[var(--radius-md)] border border-border/65 bg-[color:var(--bg-surface)]/72 px-2 py-2 text-token-meta"
                        >
                          <div className="font-medium text-[color:var(--text-primary)]">{item.name}</div>
                          <div className="min-w-0">
                            <div className="truncate font-mono text-token-meta text-[color:var(--text-tertiary)]">{item.path}</div>
                            <div className="mt-1 truncate text-token-meta text-[color:var(--text-tertiary)]">
                              {item.exports.length === 0 ? 'default export' : item.exports.join(', ')}
                            </div>
                          </div>
                          <div className="text-right text-[color:var(--text-secondary)]">{item.exports.length || 1}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </GlassCard>
            </div>
          ) : (
            <div className="grid gap-6 xl:grid-cols-[1fr_1.8fr]">
              <div className="space-y-6">
                <GlassCard title="配色视图摘要" description="根据当前 Page 自动聚焦相关 token（无命中时回退全量）" hover={false}>
                  <div className="space-y-2 text-token-meta text-[color:var(--text-secondary)]">
                    <div className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-2">
                      当前 Page 相关 token：<span className="font-medium text-[color:var(--text-primary)]">{scopedSectionRows.length}</span>
                    </div>
                    <div className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-2">
                      当前筛选结果：<span className="font-medium text-[color:var(--text-primary)]">{filteredTokenRows.length}</span>
                    </div>
                    <div className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-2">
                      分组数量：<span className="font-medium text-[color:var(--text-primary)]">{groupedTokenRows.length}</span>
                    </div>
                  </div>
                </GlassCard>

                <GlassCard title="尺寸与圆角预览" description="共享 Token 快速可视化" hover={false}>
                  <div className="space-y-5">
                    <div>
                      <div className="mb-2 text-token-meta font-medium text-[color:var(--text-tertiary)]">Radius</div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {sharedRadiusRows.map((row) => (
                          <div key={row.id} className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-2 py-2">
                            <div className="flex items-center gap-2">
                              <div className="h-8 w-8 border border-border/70 bg-[color:var(--bg-surface)]" style={{ borderRadius: row.value }} />
                              <div className="min-w-0">
                                <div className="truncate text-token-meta text-[color:var(--text-primary)]">
                                  {row.id} · {row.key}
                                </div>
                                <div className="truncate font-mono text-token-meta text-[color:var(--text-tertiary)]">{row.value}</div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-2 text-token-meta font-medium text-[color:var(--text-tertiary)]">Space</div>
                      <div className="space-y-2">
                        {sharedSpaceRows.map((row) => (
                          <div key={row.id} className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-2 py-2">
                            <div className="mb-1 text-token-meta text-[color:var(--text-primary)]">
                              {row.id} · {row.key} = {row.value}
                            </div>
                            <div className="h-2 rounded-[var(--radius-pill)] bg-[color:var(--brand-subtle)]" style={{ width: row.value }} />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </GlassCard>

                <GlassCard title="一致性门禁状态" description="token:check 会阻断样式回退" hover={false}>
                  <div className="space-y-2 text-token-meta text-[color:var(--text-secondary)]">
                    <div className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-2">
                      禁止新增：<span className="font-mono">旧动效时长类</span>、<span className="font-mono">默认阴影档位</span>、<span className="font-mono">默认圆角档位</span>
                    </div>
                    <div className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-2">
                      统一替代：<span className="font-mono">var(--radius-*)</span>、<span className="font-mono">var(--shadow-*)</span>、<span className="font-mono">motion-duration-*</span>
                    </div>
                  </div>
                </GlassCard>
              </div>

              <GlassCard title={`${activePageMeta.label} · Token 目录`} description="按分组查看并支持折叠，提升长列表可读性" hover={false}>
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(SECTION_META) as TokenSectionKey[]).map((section) => (
                      <Button
                        key={section}
                        type="button"
                        variant={activeSection === section ? 'default' : 'outline'}
                        className="rounded-[var(--radius-pill)]"
                        onClick={() => setActiveSection(section)}
                      >
                        <Palette className="mr-1.5 h-4 w-4" />
                        {SECTION_META[section].label}
                      </Button>
                    ))}
                  </div>

                  <Input
                    value={tokenSearchKeyword}
                    onChange={(event) => setTokenSearchKeyword(event.target.value)}
                    placeholder="搜索 token 名称 / 值 / 分组"
                    className="rounded-[var(--radius-md)]"
                  />

                  <div className="max-h-[58rem] space-y-2 overflow-y-auto pr-1">
                    {groupedTokenRows.length === 0 ? (
                      <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/30 px-3 py-6 text-center text-token-body-sm text-[color:var(--text-tertiary)]">
                        未找到匹配 token，请调整搜索关键字。
                      </div>
                    ) : (
                      groupedTokenRows.map(([groupName, rows], index) => (
                        <details
                          key={groupName}
                          open={tokenSearchKeyword.trim().length > 0 || index === 0}
                          className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/28"
                        >
                          <summary className="cursor-pointer px-3 py-2 text-token-body-sm font-semibold text-[color:var(--text-primary)]">
                            {groupName} <span className="ml-1 text-token-meta font-normal text-[color:var(--text-tertiary)]">({rows.length})</span>
                          </summary>
                          <div className="space-y-1 border-t border-border/60 p-2">
                            <div className="grid grid-cols-[84px_minmax(140px,1fr)_minmax(130px,1fr)_minmax(180px,1.2fr)_72px] gap-2 rounded-[var(--radius-sm)] bg-[color:var(--bg-surface)]/65 px-2 py-1.5 text-token-meta font-semibold text-[color:var(--text-secondary)]">
                              <div>编号</div>
                              <div>Token</div>
                              <div>值</div>
                              <div>备注</div>
                              <div className="text-right">色块</div>
                            </div>
                            {rows.map((row) => (
                              <div
                                key={row.id}
                                className="grid grid-cols-[84px_minmax(140px,1fr)_minmax(130px,1fr)_minmax(180px,1.2fr)_72px] items-center gap-2 rounded-[var(--radius-sm)] border border-border/60 bg-[color:var(--bg-surface)]/72 px-2 py-1.5 text-token-meta"
                              >
                                <div className="font-mono text-[color:var(--text-tertiary)]">{row.id}</div>
                                <div className="min-w-0">
                                  <div className="truncate text-[color:var(--text-primary)]">{row.key}</div>
                                  <div className="truncate font-mono text-token-meta text-[color:var(--text-tertiary)]">{row.cssVar}</div>
                                </div>
                                <div className="truncate font-mono text-[color:var(--text-secondary)]">{row.value}</div>
                                <div className="truncate text-[color:var(--text-secondary)]">{row.note}</div>
                                <div className="flex justify-end">
                                  {row.preview ? (
                                    <AppTooltip content={row.value}>
                                      <div className="h-5 w-10 rounded-[var(--radius-sm)] border border-border/70" style={{ background: row.preview }} />
                                    </AppTooltip>
                                  ) : (
                                    <span className="text-token-meta text-[color:var(--text-tertiary)]">N/A</span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </details>
                      ))
                    )}
                  </div>
                </div>
              </GlassCard>
            </div>
          )}
          </PageEntrance>
        </div>
      </PageScroll>
    </MainLayout>
  );
}


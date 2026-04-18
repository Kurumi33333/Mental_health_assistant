import { type ReactNode, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Palette, ArrowLeft } from 'lucide-react';

import MainLayout from '@/components/layout/MainLayout';
import { GlassCard, PageHeader } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TOKENS } from '@/generated/tokens';

type TokenSectionKey = keyof typeof TOKENS;

interface TokenRow {
  id: string;
  index: number;
  key: string;
  value: string;
  cssVar: string;
  group: string;
  preview: string | null;
}

interface ComponentDemo {
  id: string;
  key: 'button' | 'input' | 'chat-bubble' | 'surface-card';
  title: string;
  annotation: string;
  tokens: string[];
}

const SECTION_META: Record<TokenSectionKey, { label: string; prefix: string }> = {
  shared: { label: 'Shared', prefix: 'S' },
  light: { label: 'Light', prefix: 'L' },
  dark: { label: 'Dark', prefix: 'D' },
};

const HSL_TRIPLET_PATTERN = /^-?\d+(\.\d+)?\s+-?\d+(\.\d+)?%\s+-?\d+(\.\d+)?%$/;

const COMPONENT_DEMOS: ComponentDemo[] = [
  {
    id: 'C-001',
    key: 'button',
    title: 'Button 组件',
    annotation: '注释：按钮高度统一来自 interaction-button-height-*，圆角来自 radius-md，避免页面内重复定义按钮尺寸。',
    tokens: ['interaction-button-height-sm', 'interaction-button-height-md', 'interaction-button-height-lg', 'radius-md'],
  },
  {
    id: 'C-002',
    key: 'input',
    title: 'Input 组件',
    annotation: '注释：输入框统一消费 semantic-input、semantic-ring 与 radius-md，确保表单交互样式一致。',
    tokens: ['semantic-input', 'semantic-ring', 'radius-md', 'text-primary'],
  },
  {
    id: 'C-003',
    key: 'chat-bubble',
    title: 'Chat Bubble 组件',
    annotation: '注释：消息气泡区分用户/AI 的背景与文本 token，并固定使用 radius-bubble 与 radius-bubble-ai。',
    tokens: ['chat-msg-user-bg', 'chat-msg-user-text', 'chat-msg-ai-bg', 'chat-msg-ai-text', 'radius-bubble', 'radius-bubble-ai'],
  },
  {
    id: 'C-004',
    key: 'surface-card',
    title: 'Card Surface 组件',
    annotation: '注释：卡片表面通过 shadow-card、surface-bg 和 space-* 统一控制层级、间距与可读性。',
    tokens: ['shadow-card', 'surface-bg', 'space-4', 'radius-lg'],
  },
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
  }));
}

function renderComponentDemoPreview(demoKey: ComponentDemo['key']): ReactNode {
  if (demoKey === 'button') {
    const buttonHeights = [
      { label: 'SM', height: TOKENS.shared['interaction-button-height-sm'] },
      { label: 'MD', height: TOKENS.shared['interaction-button-height-md'] },
      { label: 'LG', height: TOKENS.shared['interaction-button-height-lg'] },
    ];

    return (
      <div className="flex flex-wrap gap-2">
        {buttonHeights.map((item) => (
          <Button key={item.label} className="min-w-24 rounded-[var(--radius-md)] px-3" style={{ height: item.height }}>
            {item.label} · {item.height}
          </Button>
        ))}
      </div>
    );
  }

  if (demoKey === 'input') {
    return (
      <div className="space-y-2">
        <Input placeholder="默认输入框（可编辑）" className="rounded-[var(--radius-md)]" />
        <Input value="只读态输入框" readOnly className="rounded-[var(--radius-md)]" />
      </div>
    );
  }

  if (demoKey === 'chat-bubble') {
    return (
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/45 p-3">
          <div className="text-xs text-[color:var(--text-tertiary)]">AI 气泡</div>
          <div className="mt-2 rounded-[var(--radius-bubble-ai)] bg-[color:var(--msg-ai-bg)] px-3 py-2 text-sm text-[color:var(--msg-ai-text)]">
            这是一个 AI 消息样式示例。
          </div>
        </div>
        <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/45 p-3">
          <div className="text-xs text-[color:var(--text-tertiary)]">用户气泡</div>
          <div className="mt-2 rounded-[var(--radius-bubble)] bg-[color:var(--msg-user-bg)] px-3 py-2 text-sm text-[color:var(--msg-user-text)]">
            这是一个用户消息样式示例。
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-surface)]/80 p-[var(--space-4)]" style={{ boxShadow: 'var(--shadow-card)' }}>
      <div className="text-sm text-[color:var(--text-primary)]">Card Header</div>
      <div className="mt-2 text-xs text-[color:var(--text-secondary)]">用于预览 surface + shadow + spacing 的组合效果。</div>
      <div className="mt-3 h-2 rounded-[var(--radius-pill)] bg-[color:var(--brand-subtle)]" />
    </div>
  );
}

export default function DesignSystemPreviewPage() {
  const [activeSection, setActiveSection] = useState<TokenSectionKey>('shared');
  const [searchKeyword, setSearchKeyword] = useState('');
  const sectionRows = useMemo(() => buildTokenRows(activeSection), [activeSection]);

  const filteredRows = useMemo(() => {
    if (!searchKeyword.trim()) return sectionRows;
    const keyword = searchKeyword.trim().toLowerCase();
    return sectionRows.filter((row) => row.key.toLowerCase().includes(keyword) || row.value.toLowerCase().includes(keyword) || row.group.toLowerCase().includes(keyword));
  }, [searchKeyword, sectionRows]);

  const groupedRows = useMemo(() => {
    const grouped: Record<string, TokenRow[]> = {};
    filteredRows.forEach((row) => {
      if (!grouped[row.group]) grouped[row.group] = [];
      grouped[row.group].push(row);
    });
    return Object.entries(grouped).sort(([groupA], [groupB]) => groupA.localeCompare(groupB));
  }, [filteredRows]);

  const sharedRadiusRows = useMemo(() => buildTokenRows('shared').filter((row) => row.group === 'radius'), []);
  const sharedSpaceRows = useMemo(() => buildTokenRows('shared').filter((row) => row.group === 'space'), []);

  return (
    <MainLayout>
      <div className="h-full overflow-y-auto px-6 py-6">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
          <PageHeader title="Design System Preview" description="基于 Style Dictionary Token 的统一样式与组件预览（Admin）" />

          <div className="flex flex-wrap items-center gap-3">
            <Button asChild variant="outline" className="rounded-[var(--radius-pill)]">
              <Link to="/admin">
                <ArrowLeft className="mr-2 h-4 w-4" />
                返回管理员中心
              </Link>
            </Button>
            <div className="rounded-[var(--radius-pill)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-1.5 text-xs text-[color:var(--text-tertiary)]">
              Token 总数：{sectionRows.length}
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.1fr_1.9fr]">
            <div className="space-y-6">
              <GlassCard title="一致性门禁状态" description="token:check 会执行自动化样式门禁（防止回退）" hover={false}>
                <div className="space-y-2 text-xs text-[color:var(--text-secondary)]">
                  <div className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-2">
                    禁止新增：<span className="font-mono">旧动效时长类（200/300/500）</span>、<span className="font-mono">默认阴影档位</span>、<span className="font-mono">默认圆角档位</span>
                  </div>
                  <div className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-3 py-2">
                    禁止新增：<span className="font-mono">直接缓动字面量</span> 与阴影字面量（<span className="font-mono">hsl/color-mix</span>）。
                  </div>
                  <div className="text-[color:var(--text-tertiary)]">
                    统一替代：<span className="font-mono">var(--radius-*)</span>、<span className="font-mono">var(--shadow-*)</span>、<span className="font-mono">motion-duration-*</span> 与中心动效配置。
                  </div>
                </div>
              </GlassCard>

              <GlassCard title="组件预览区（带注释）" description="组件会直接渲染，并标注其依赖的 token" hover={false}>
                <div className="space-y-4">
                  {COMPONENT_DEMOS.map((demo) => (
                    <div key={demo.id} className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/35 p-3">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="text-sm font-semibold text-[color:var(--text-primary)]">
                          {demo.id} · {demo.title}
                        </div>
                        <div className="rounded-[var(--radius-pill)] border border-border/65 px-2 py-0.5 text-[10px] text-[color:var(--text-tertiary)]">
                          component
                        </div>
                      </div>
                      <div className="mb-3">{renderComponentDemoPreview(demo.key)}</div>
                      <div className="text-xs text-[color:var(--text-secondary)]">{demo.annotation}</div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {demo.tokens.map((token) => (
                          <span
                            key={`${demo.id}-${token}`}
                            className="rounded-[var(--radius-pill)] border border-border/65 bg-[color:var(--bg-surface)]/70 px-2 py-0.5 font-mono text-[10px] text-[color:var(--text-tertiary)]"
                          >
                            {token}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>

              <GlassCard title="尺寸与圆角预览" description="共享 Token 快速可视化" hover={false}>
                <div className="space-y-5">
                  <div>
                    <div className="mb-2 text-xs font-medium text-[color:var(--text-tertiary)]">Radius</div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {sharedRadiusRows.map((row) => (
                        <div key={row.id} className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-2 py-2">
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-8 border border-border/70 bg-[color:var(--bg-surface)]" style={{ borderRadius: row.value }} />
                            <div className="min-w-0">
                              <div className="truncate text-xs text-[color:var(--text-primary)]">{row.id} · {row.key}</div>
                              <div className="truncate font-mono text-xs text-[color:var(--text-tertiary)]">{row.value}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 text-xs font-medium text-[color:var(--text-tertiary)]">Space</div>
                    <div className="space-y-2">
                      {sharedSpaceRows.map((row) => (
                        <div key={row.id} className="rounded-[var(--radius-md)] border border-border/70 bg-[color:var(--bg-elevated)]/35 px-2 py-2">
                          <div className="mb-1 text-xs text-[color:var(--text-primary)]">{row.id} · {row.key} = {row.value}</div>
                          <div className="h-2 rounded-[var(--radius-pill)] bg-[color:var(--brand-subtle)]" style={{ width: row.value }} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </GlassCard>
            </div>

            <GlassCard title="Token 目录（自动同步）" description="按分组分类展示，支持搜索、编号与色值预览" hover={false}>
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
                  value={searchKeyword}
                  onChange={(event) => setSearchKeyword(event.target.value)}
                  placeholder="搜索 token 名称/值/分组"
                  className="rounded-[var(--radius-md)]"
                />

                <div className="max-h-[52rem] space-y-4 overflow-y-auto pr-1">
                  {groupedRows.length === 0 ? (
                    <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/30 px-3 py-6 text-center text-sm text-[color:var(--text-tertiary)]">
                      未找到匹配 token，请调整搜索关键字。
                    </div>
                  ) : (
                    groupedRows.map(([groupName, rows]) => (
                      <div key={groupName} className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/28 p-3">
                        <div className="mb-2 flex items-center justify-between">
                          <div className="text-sm font-semibold text-[color:var(--text-primary)]">{groupName}</div>
                          <div className="text-xs text-[color:var(--text-tertiary)]">{rows.length} items</div>
                        </div>

                        <div className="space-y-2">
                          {rows.map((row) => (
                            <div key={row.id} className="grid grid-cols-[92px_minmax(180px,1fr)_minmax(220px,1fr)_88px] items-center gap-2 rounded-[var(--radius-md)] border border-border/65 bg-[color:var(--bg-surface)]/75 px-2 py-2 text-xs">
                              <div className="font-mono text-[color:var(--text-tertiary)]">{row.id}</div>
                              <div className="min-w-0">
                                <div className="truncate text-[color:var(--text-primary)]">{row.key}</div>
                                <div className="truncate font-mono text-[color:var(--text-tertiary)]">{row.cssVar}</div>
                              </div>
                              <div className="min-w-0 truncate font-mono text-[color:var(--text-secondary)]">{row.value}</div>
                              <div className="flex justify-end">
                                {row.preview ? (
                                  <div className="h-6 w-12 rounded-[var(--radius-sm)] border border-border/70" style={{ background: row.preview }} title={row.value} />
                                ) : (
                                  <div className="rounded-[var(--radius-sm)] border border-border/70 bg-[color:var(--bg-elevated)]/40 px-1.5 py-0.5 text-[10px] text-[color:var(--text-tertiary)]">
                                    N/A
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

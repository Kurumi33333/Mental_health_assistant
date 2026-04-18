import { useMemo, useState } from 'react';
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

const SECTION_META: Record<TokenSectionKey, { label: string; prefix: string }> = {
  shared: { label: 'Shared', prefix: 'S' },
  light: { label: 'Light', prefix: 'L' },
  dark: { label: 'Dark', prefix: 'D' },
};

const HSL_TRIPLET_PATTERN = /^-?\d+(\.\d+)?\s+-?\d+(\.\d+)?%\s+-?\d+(\.\d+)?%$/;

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
              <GlassCard title="组件预览区" description="用于调试组件状态与主题表现" hover={false}>
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <Button className="rounded-[var(--radius-md)]">Primary</Button>
                    <Button variant="outline" className="rounded-[var(--radius-md)]">Outline</Button>
                    <Button variant="ghost" className="rounded-[var(--radius-md)]">Ghost</Button>
                  </div>
                  <Input placeholder="输入框样式预览" className="rounded-[var(--radius-md)]" />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/45 p-3">
                      <div className="text-sm text-[color:var(--text-primary)]">AI 气泡</div>
                      <div className="mt-2 rounded-[var(--radius-bubble-ai)] bg-[color:var(--msg-ai-bg)] px-3 py-2 text-sm text-[color:var(--msg-ai-text)]">
                        这是一个 AI 消息样式示例。
                      </div>
                    </div>
                    <div className="rounded-[var(--radius-lg)] border border-border/70 bg-[color:var(--bg-elevated)]/45 p-3">
                      <div className="text-sm text-[color:var(--text-primary)]">用户气泡</div>
                      <div className="mt-2 rounded-[var(--radius-bubble)] bg-[color:var(--msg-user-bg)] px-3 py-2 text-sm text-[color:var(--msg-user-text)]">
                        这是一个用户消息样式示例。
                      </div>
                    </div>
                  </div>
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

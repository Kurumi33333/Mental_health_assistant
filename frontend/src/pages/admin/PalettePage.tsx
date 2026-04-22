import { useMemo, useState } from 'react';
import { ArrowLeft, Download, RotateCcw, Save } from 'lucide-react';
import { Link } from 'react-router-dom';

import MainLayout from '@/components/layout/MainLayout';
import { GlassCard, PageHeader } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DEFAULT_PALETTE_CONFIG, PALETTE_FIELDS, clearPaletteConfig, exportPaletteConfig, loadPaletteConfig, palettePreviewStyle, savePaletteConfig, type PaletteConfig } from '@/lib/palette-config';

export default function PalettePage() {
  const [config, setConfig] = useState<PaletteConfig>(() => loadPaletteConfig());
  const previewStyle = useMemo(() => palettePreviewStyle(config), [config]);

  const handleChange = (key: keyof PaletteConfig, value: string) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    clearPaletteConfig();
    setConfig({ ...DEFAULT_PALETTE_CONFIG });
  };

  const handleSave = () => {
    savePaletteConfig(config);
  };

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-6">
        <div className="mb-4">
          <Button asChild variant="ghost">
            <Link to="/chat">
              <ArrowLeft className="mr-2 h-4 w-4" />
              返回应用
            </Link>
          </Button>
        </div>

        <PageHeader
          title="前端调色板"
          description="可视化编辑主题色、次主题色与 hover 色；支持本地保存与导出 JSON，不会回写项目 token。"
          action={<div className="text-token-body-sm text-[color:var(--text-secondary)]">路由：/palette</div>}
        />

        <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
          <GlassCard title="颜色配置" hover={false} contentClassName="space-y-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {PALETTE_FIELDS.map((field) => (
                <div key={field.key} className="space-y-2 rounded-[var(--radius-lg)] border border-border/60 bg-background/30 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <Label className="text-token-body-sm font-semibold text-foreground">{field.label}</Label>
                      <p className="mt-1 text-token-meta text-[color:var(--text-secondary)]">{field.description}</p>
                    </div>
                    <div
                      className="h-9 w-9 rounded-[var(--radius-md)] border border-border/60"
                      style={{ backgroundColor: config[field.key] }}
                      aria-hidden="true"
                    />
                  </div>

                  <Input
                    type="text"
                    value={config[field.key]}
                    onChange={(event) => handleChange(field.key, event.target.value)}
                    aria-label={field.label}
                  />
                  <div className="text-token-meta text-[color:var(--text-tertiary)]">映射变量：{field.cssVariable}</div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 border-t border-border/60 pt-4">
              <Button type="button" onClick={handleSave}>
                <Save className="mr-2 h-4 w-4" />
                保存到浏览器
              </Button>
              <Button type="button" variant="outline" onClick={() => exportPaletteConfig(config)}>
                <Download className="mr-2 h-4 w-4" />
                导出 JSON
              </Button>
              <Button type="button" variant="ghost" onClick={handleReset}>
                <RotateCcw className="mr-2 h-4 w-4" />
                恢复默认
              </Button>
            </div>
          </GlassCard>

          <GlassCard title="实时预览" hover={false} contentClassName="space-y-4">
            <div className="rounded-[var(--radius-xl)] border border-border/60 bg-card p-5" style={previewStyle}>
              <div className="rounded-[var(--radius-lg)] border px-4 py-4" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border-default)' }}>
                <h3 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>预览卡片</h3>
                <p className="mt-2 text-token-body-sm" style={{ color: 'var(--text-secondary)' }}>
                  当前预览仅作用于本页，方便你快速比较主题色、次主题色与 hover 色。
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="rounded-[var(--radius-md)] px-4 py-2 text-token-body-sm font-medium"
                    style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
                  >
                    主题按钮
                  </button>
                  <button
                    type="button"
                    className="rounded-[var(--radius-md)] px-4 py-2 text-token-body-sm font-medium"
                    style={{ backgroundColor: 'var(--secondary)', color: 'var(--secondary-foreground)' }}
                  >
                    次主题按钮
                  </button>
                  <button
                    type="button"
                    className="rounded-[var(--radius-md)] border px-4 py-2 text-token-body-sm font-medium"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-foreground)', borderColor: 'var(--border-default)' }}
                  >
                    Hover / 强调背景
                  </button>
                </div>
              </div>

              <div className="rounded-[var(--radius-lg)] border px-4 py-4" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border-default)' }}>
                <div className="text-token-meta" style={{ color: 'var(--text-tertiary)' }}>文字层级</div>
                <div className="mt-2 text-token-body-sm" style={{ color: 'var(--text-primary)' }}>主文字用于标题与重点信息</div>
                <div className="mt-1 text-token-body-sm" style={{ color: 'var(--text-secondary)' }}>次文字用于说明与辅助内容</div>
                <div className="mt-1 text-token-meta" style={{ color: 'var(--text-tertiary)' }}>弱文字用于 meta 与提示</div>
              </div>
            </div>

            <div className="rounded-[var(--radius-lg)] border border-border/60 bg-background/25 px-4 py-3 text-token-body-sm text-[color:var(--text-secondary)]">
              本页支持浏览器本地保存、恢复默认和导出 JSON；不会修改 [`frontend/tokens/tokens.json`](frontend/tokens/tokens.json:1)。
            </div>
          </GlassCard>
        </div>
      </div>
    </MainLayout>
  );
}

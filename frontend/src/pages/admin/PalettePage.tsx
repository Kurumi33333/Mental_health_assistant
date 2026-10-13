import { useMemo, useState } from 'react';
import { ArrowLeft, Download, RotateCcw, Save } from 'lucide-react';
import { Link } from 'react-router-dom';

import MainLayout from '@/components/layout/MainLayout';
import { GlassCard, PageEntrance, PageHeader, PageScroll } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DEFAULT_PALETTE_CONFIG, PALETTE_FIELDS, applyPaletteConfigToDocument, clearPaletteConfig, exportPaletteConfig, formatPickerValue, loadPaletteConfig, palettePreviewStyle, parseColorForPicker, resolvePalettePreviewColor, savePaletteConfig, type PaletteConfig } from '@/lib/palette-config';

export default function PalettePage() {
  const [config, setConfig] = useState<PaletteConfig>(() => loadPaletteConfig());
  const [advancedMode, setAdvancedMode] = useState(false);
  const previewStyle = useMemo(() => palettePreviewStyle(config), [config]);
  const previewHoverButtonClassName = 'rounded-[var(--radius-md)] border px-4 py-2 text-token-body-sm font-medium text-[color:var(--text-primary)] transition-[background-color,border-color,color] motion-duration-normal motion-ease-out hover:bg-[var(--bg-hover)]';

  const handleChange = (key: keyof PaletteConfig, value: string) => {
    setConfig((prev) => {
      const next = { ...prev, [key]: value };
      applyPaletteConfigToDocument(next);
      return next;
    });
  };

  const handleReset = () => {
    clearPaletteConfig();
    const next = { ...DEFAULT_PALETTE_CONFIG };
    applyPaletteConfigToDocument(next);
    setConfig(next);
  };

  const handleSave = () => {
    savePaletteConfig(config);
    applyPaletteConfigToDocument(config);
  };

  return (
    <MainLayout>
      <PageScroll>
      <div className="mx-auto w-full max-w-6xl px-4 py-6">
        <PageEntrance>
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
                      style={{ backgroundColor: resolvePalettePreviewColor(field.key, config) }}
                      aria-hidden="true"
                    />
                  </div>

                  <Input
                    type="color"
                    value={parseColorForPicker(field, config[field.key])}
                    onChange={(event) => handleChange(field.key, formatPickerValue(field, event.target.value))}
                    aria-label={`${field.label} 颜色选择器`}
                    className="h-11 w-full cursor-pointer p-1"
                  />
                  {advancedMode && (
                    <Input
                      type="text"
                      value={config[field.key]}
                      onChange={(event) => handleChange(field.key, event.target.value)}
                      aria-label={field.label}
                    />
                  )}
                  <div className="flex items-center justify-between gap-3 text-token-meta text-[color:var(--text-tertiary)]">
                    <span>映射变量：{field.cssVariable}</span>
                    <span>{field.kind === 'hsl' ? 'HSL 语义色' : 'HEX / RGBA 颜色'}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 border-t border-border/60 pt-4">
              <Button type="button" variant="outline" onClick={() => setAdvancedMode((value) => !value)}>
                {advancedMode ? '关闭高级模式' : '开启高级模式'}
              </Button>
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
              <div className="rounded-[var(--radius-lg)] border px-4 py-4" style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'var(--border-default)' }}>
                <h3 className="text-token-title-card font-semibold" style={{ color: 'var(--text-primary)' }}>预览卡片</h3>
                <p className="mt-2 text-token-body-sm" style={{ color: 'var(--text-secondary)' }}>
                  当前预览仅作用于本页，方便你快速比较主题色、次主题色与 hover 色。
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="rounded-[var(--radius-md)] px-4 py-2 text-token-body-sm font-medium"
                    style={{ backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}
                  >
                    主题按钮
                  </button>
                  <button
                    type="button"
                    className="rounded-[var(--radius-md)] px-4 py-2 text-token-body-sm font-medium"
                    style={{ backgroundColor: 'hsl(var(--secondary))', color: 'hsl(var(--secondary-foreground))' }}
                  >
                    次主题按钮
                  </button>
                  <button
                    type="button"
                    className="rounded-[var(--radius-md)] border px-4 py-2 text-token-body-sm font-medium"
                    style={{ backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--accent-foreground))', borderColor: 'var(--border-default)' }}
                  >
                    Hover / 强调背景
                  </button>
                  <button
                    type="button"
                    className={previewHoverButtonClassName}
                    style={{ backgroundColor: 'transparent', borderColor: 'var(--border-default)' }}
                  >
                    Hover 状态预览
                  </button>
                </div>
              </div>

              <div className="rounded-[var(--radius-lg)] border px-4 py-4" style={{ backgroundColor: 'hsl(var(--background))', borderColor: 'var(--border-default)' }}>
                <div className="text-token-meta" style={{ color: 'var(--text-tertiary)' }}>文字层级</div>
                <div className="mt-2 text-token-body-sm" style={{ color: 'var(--text-primary)' }}>主文字用于标题与重点信息</div>
                <div className="mt-1 text-token-body-sm" style={{ color: 'var(--text-secondary)' }}>次文字用于说明与辅助内容</div>
                <div className="mt-1 text-token-meta" style={{ color: 'var(--text-tertiary)' }}>弱文字用于 meta 与提示</div>
                <div className="mt-4 rounded-[var(--radius-md)] border px-3 py-3" style={{ borderColor: 'var(--border-default)', backgroundColor: 'var(--brand-subtle)' }}>
                  {/* --brand-primary(#EDE1D3) 是**底纹色**，当正文颜色用对比度只有 ~1.1:1。
                      预览一个底纹色应该用色块，不能用它来渲染文字。 */}
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-block h-4 w-4 flex-shrink-0 rounded-[var(--radius-xs)] border"
                      style={{ backgroundColor: 'var(--brand-primary)', borderColor: 'var(--border-default)' }}
                    />
                    <span className="text-token-body-sm font-medium" style={{ color: 'var(--text-primary)' }}>品牌 / 边框 / 弱化背景预览</span>
                  </div>
                  <div className="mt-1 text-token-meta" style={{ color: 'var(--text-secondary)' }}>用于品牌强调、hover 弱背景与边框观感检查</div>
                </div>
              </div>
            </div>

            <div className="rounded-[var(--radius-lg)] border border-border/60 bg-background/25 px-4 py-3 text-token-body-sm text-[color:var(--text-secondary)]">
              本页支持浏览器本地保存、恢复默认和导出 JSON；不会修改 [`frontend/tokens/tokens.json`](frontend/tokens/tokens.json:1)。
            </div>
          </GlassCard>
        </div>
        </PageEntrance>
      </div>
      </PageScroll>
    </MainLayout>
  );
}

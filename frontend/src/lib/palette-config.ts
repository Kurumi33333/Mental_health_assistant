import { TOKENS } from '@/generated/tokens';

export const PALETTE_STORAGE_KEY = 'mental-health-assistant.palette-config.v1';

export interface PaletteConfig {
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  accent: string;
  accentForeground: string;
  background: string;
  card: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  hoverSurface: string;
  brandPrimary: string;
  brandSubtle: string;
  borderDefault: string;
}

export const DEFAULT_PALETTE_CONFIG: PaletteConfig = {
  primary: TOKENS.light['semantic-primary'],
  primaryForeground: TOKENS.light['semantic-primary-foreground'],
  secondary: TOKENS.light['semantic-secondary'],
  secondaryForeground: TOKENS.light['semantic-secondary-foreground'],
  accent: TOKENS.light['semantic-accent'],
  accentForeground: TOKENS.light['semantic-accent-foreground'],
  background: TOKENS.light['semantic-background'],
  card: TOKENS.light['semantic-card'],
  textPrimary: TOKENS.light['text-primary'],
  textSecondary: TOKENS.light['text-secondary'],
  textTertiary: TOKENS.light['text-tertiary'],
  hoverSurface: TOKENS.light['surface-bg-hover'],
  brandPrimary: TOKENS.light['chat-brand-primary'],
  brandSubtle: TOKENS.light['chat-brand-subtle'],
  borderDefault: TOKENS.light['chat-border-default'],
};

export interface PaletteFieldDefinition {
  key: keyof PaletteConfig;
  label: string;
  description: string;
  cssVariable: string;
}

export const PALETTE_FIELDS: PaletteFieldDefinition[] = [
  { key: 'primary', label: '主题色', description: '主按钮与核心强调色', cssVariable: '--primary' },
  { key: 'primaryForeground', label: '主题反色', description: '主题按钮上的文字', cssVariable: '--primary-foreground' },
  { key: 'secondary', label: '次主题色', description: '次级容器与弱化按钮', cssVariable: '--secondary' },
  { key: 'secondaryForeground', label: '次主题反色', description: '次级容器上的文字', cssVariable: '--secondary-foreground' },
  { key: 'accent', label: 'Hover 色', description: '悬浮与轻强调背景', cssVariable: '--accent' },
  { key: 'accentForeground', label: 'Hover 反色', description: '轻强调背景上的文字', cssVariable: '--accent-foreground' },
  { key: 'background', label: '页面背景', description: '页面主背景', cssVariable: '--background' },
  { key: 'card', label: '卡片背景', description: '卡片与面板背景', cssVariable: '--card' },
  { key: 'textPrimary', label: '主文字', description: '正文主文字', cssVariable: '--text-primary' },
  { key: 'textSecondary', label: '次文字', description: '说明与辅助文案', cssVariable: '--text-secondary' },
  { key: 'textTertiary', label: '弱文字', description: 'meta 与更弱提示', cssVariable: '--text-tertiary' },
  { key: 'hoverSurface', label: '悬浮表面', description: 'surface hover 背景', cssVariable: '--bg-hover' },
  { key: 'brandPrimary', label: '品牌色', description: '品牌 alias 与聊天强调', cssVariable: '--brand-primary' },
  { key: 'brandSubtle', label: '品牌弱化色', description: '轻量品牌背景', cssVariable: '--brand-subtle' },
  { key: 'borderDefault', label: '边框色', description: '默认边框', cssVariable: '--border-default' },
];

export function sanitizePaletteConfig(input: Partial<PaletteConfig> | null | undefined): PaletteConfig {
  if (!input) {
    return { ...DEFAULT_PALETTE_CONFIG };
  }

  const next = { ...DEFAULT_PALETTE_CONFIG };
  PALETTE_FIELDS.forEach((field) => {
    const value = input[field.key];
    if (typeof value === 'string' && value.trim().length > 0) {
      next[field.key] = value.trim();
    }
  });
  return next;
}

export function loadPaletteConfig(): PaletteConfig {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_PALETTE_CONFIG };
  }

  try {
    const raw = window.localStorage.getItem(PALETTE_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_PALETTE_CONFIG };
    }
    return sanitizePaletteConfig(JSON.parse(raw) as Partial<PaletteConfig>);
  } catch {
    return { ...DEFAULT_PALETTE_CONFIG };
  }
}

export function savePaletteConfig(config: PaletteConfig): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(PALETTE_STORAGE_KEY, JSON.stringify(config, null, 2));
}

export function clearPaletteConfig(): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.removeItem(PALETTE_STORAGE_KEY);
}

export function exportPaletteConfig(config: PaletteConfig): void {
  if (typeof window === 'undefined') {
    return;
  }

  const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'palette-config.json';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.URL.revokeObjectURL(url);
}

export function palettePreviewStyle(config: PaletteConfig): Record<string, string> {
  return {
    '--primary': config.primary,
    '--primary-foreground': config.primaryForeground,
    '--secondary': config.secondary,
    '--secondary-foreground': config.secondaryForeground,
    '--accent': config.accent,
    '--accent-foreground': config.accentForeground,
    '--background': config.background,
    '--card': config.card,
    '--text-primary': config.textPrimary,
    '--text-secondary': config.textSecondary,
    '--text-tertiary': config.textTertiary,
    '--bg-hover': config.hoverSurface,
    '--brand-primary': config.brandPrimary,
    '--brand-subtle': config.brandSubtle,
    '--border-default': config.borderDefault,
  } as Record<string, string>;
}

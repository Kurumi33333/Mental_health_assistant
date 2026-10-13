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
  textBrand: string;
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
  textBrand: TOKENS.light['text-brand'],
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
  kind: 'hsl' | 'color';
}

export const PALETTE_FIELDS: PaletteFieldDefinition[] = [
  { key: 'primary', label: '主题色', description: '主按钮与核心强调色', cssVariable: '--primary', kind: 'hsl' },
  { key: 'primaryForeground', label: '主题反色', description: '主题按钮上的文字', cssVariable: '--primary-foreground', kind: 'hsl' },
  { key: 'secondary', label: '次主题色', description: '次级容器与弱化按钮', cssVariable: '--secondary', kind: 'hsl' },
  { key: 'secondaryForeground', label: '次主题反色', description: '次级容器上的文字', cssVariable: '--secondary-foreground', kind: 'hsl' },
  { key: 'accent', label: 'Hover 色', description: '悬浮与轻强调背景', cssVariable: '--accent', kind: 'hsl' },
  { key: 'accentForeground', label: 'Hover 反色', description: '轻强调背景上的文字', cssVariable: '--accent-foreground', kind: 'hsl' },
  { key: 'background', label: '页面背景', description: '页面主背景', cssVariable: '--background', kind: 'hsl' },
  { key: 'card', label: '卡片背景', description: '卡片与面板背景', cssVariable: '--card', kind: 'hsl' },
  { key: 'textPrimary', label: '主文字', description: '正文主文字', cssVariable: '--text-primary', kind: 'color' },
  { key: 'textSecondary', label: '次文字', description: '说明与辅助文案', cssVariable: '--text-secondary', kind: 'color' },
  { key: 'textTertiary', label: '弱文字', description: 'meta 与更弱提示', cssVariable: '--text-tertiary', kind: 'color' },
  { key: 'textBrand', label: '品牌文字', description: '品牌强调文字与图标', cssVariable: '--text-brand', kind: 'color' },
  { key: 'hoverSurface', label: '悬浮表面', description: 'surface hover 背景', cssVariable: '--bg-hover', kind: 'color' },
  { key: 'brandPrimary', label: '品牌色', description: '品牌 alias 与聊天强调', cssVariable: '--brand-primary', kind: 'color' },
  { key: 'brandSubtle', label: '品牌弱化色', description: '轻量品牌背景', cssVariable: '--brand-subtle', kind: 'color' },
  { key: 'borderDefault', label: '边框色', description: '默认边框', cssVariable: '--border-default', kind: 'color' },
];

const SEMANTIC_HSL_KEYS: Array<keyof PaletteConfig> = [
  'primary',
  'primaryForeground',
  'secondary',
  'secondaryForeground',
  'accent',
  'accentForeground',
  'background',
  'card',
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
    '--text-brand': config.textBrand,
    '--bg-hover': config.hoverSurface,
    '--brand-primary': config.brandPrimary,
    '--brand-subtle': config.brandSubtle,
    '--border-default': config.borderDefault,
  } as Record<string, string>;
}

export function applyPaletteConfigToDocument(config: PaletteConfig): void {
  if (typeof document === 'undefined') {
    return;
  }

  const root = document.documentElement;
  const styles = palettePreviewStyle(config);
  Object.entries(styles).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
}

export function resolvePalettePreviewColor(key: keyof PaletteConfig, config: PaletteConfig): string {
  const value = config[key];
  return SEMANTIC_HSL_KEYS.includes(key) ? `hsl(${value})` : value;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function componentToHex(value: number): string {
  return value.toString(16).padStart(2, '0');
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const normalized = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return null;
  }
  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${componentToHex(clamp(Math.round(r), 0, 255))}${componentToHex(clamp(Math.round(g), 0, 255))}${componentToHex(clamp(Math.round(b), 0, 255))}`;
}

export function rgbToHslTriplet(r: number, g: number, b: number): string {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  const lightness = (max + min) / 2;

  let hue = 0;
  if (delta !== 0) {
    switch (max) {
      case red:
        hue = ((green - blue) / delta) % 6;
        break;
      case green:
        hue = (blue - red) / delta + 2;
        break;
      default:
        hue = (red - green) / delta + 4;
        break;
    }
    hue *= 60;
    if (hue < 0) hue += 360;
  }

  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  return `${Math.round(hue)} ${Math.round(saturation * 100)}% ${Math.round(lightness * 100)}%`;
}

export function hslTripletToHex(value: string): string | null {
  const match = value.trim().match(/^(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)%\s+(-?\d+(?:\.\d+)?)%$/);
  if (!match) {
    return null;
  }

  const h = ((Number.parseFloat(match[1]) % 360) + 360) % 360;
  const s = clamp(Number.parseFloat(match[2]), 0, 100) / 100;
  const l = clamp(Number.parseFloat(match[3]), 0, 100) / 100;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - chroma / 2;

  let red = 0;
  let green = 0;
  let blue = 0;

  if (h < 60) {
    red = chroma; green = x; blue = 0;
  } else if (h < 120) {
    red = x; green = chroma; blue = 0;
  } else if (h < 180) {
    red = 0; green = chroma; blue = x;
  } else if (h < 240) {
    red = 0; green = x; blue = chroma;
  } else if (h < 300) {
    red = x; green = 0; blue = chroma;
  } else {
    red = chroma; green = 0; blue = x;
  }

  return rgbToHex((red + m) * 255, (green + m) * 255, (blue + m) * 255);
}

export function parseColorForPicker(field: PaletteFieldDefinition, value: string): string {
  if (field.kind === 'hsl') {
    return hslTripletToHex(value) ?? hslTripletToHex(DEFAULT_PALETTE_CONFIG[field.key]) ?? '#7FBE9F';
  }

  const rgbaMatch = value.trim().match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (rgbaMatch) {
    return rgbToHex(Number(rgbaMatch[1]), Number(rgbaMatch[2]), Number(rgbaMatch[3]));
  }

  return hexToRgb(value) ? value : DEFAULT_PALETTE_CONFIG[field.key];
}

export function formatPickerValue(field: PaletteFieldDefinition, hex: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) {
    return field.kind === 'hsl' ? DEFAULT_PALETTE_CONFIG[field.key] : hex;
  }

  if (field.kind === 'hsl') {
    return rgbToHslTriplet(rgb.r, rgb.g, rgb.b);
  }

  return hex;
}

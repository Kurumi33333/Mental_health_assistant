/**
 * 心理健康助手 - 统一设计系统配置
 * 
 * 设计原则：
 * - 安全感优先于精致感
 * - 稳定感优先于设计感  
 * - 清晰引导优先于信息密度
 * - 克制、温和、理性、可信
 */

import { TOKENS } from '@/generated/tokens';

const SHARED = TOKENS.shared;

// ============ 圆角体系 (四级递进系统) ============
/**
 * XS: 4px  - 极小元素（点状指示器、小徽章）
 * SM: 8px  - 标签、Badge、小型标识
 * MD: 12px - 按钮、输入框、小弹窗、Tooltip
 * LG: 16px - 主卡片、大容器、模态框
 * 
 * 规则：卡片 > 按钮 > 标签 > 指示器
 */
export const BORDER_RADIUS = {
  xs: '4px',
  sm: SHARED['radius-sm'],
  md: SHARED['radius-md'],
  lg: SHARED['radius-lg'],
} as const;

// ============ 极简语义配色系统 ============
/**
 * 全站仅保留暖中性色 + 绿色语义层：
 * - 文本层：primary / secondary / tertiary
 * - 品牌层：brand-primary / accent-brand
 * - 状态层：severity-low / severity-mid / severity-high
 */
export const COLORS = {
  // 成功/低风险
  safe: {
    main: 'var(--severity-low)',
    light: 'var(--bg-elevated)',
    subtle: 'var(--bg-surface)',
  },
  // 主品牌/可信引导
  trust: {
    main: 'var(--brand-primary)',
    light: 'var(--bg-elevated)',
    subtle: 'var(--bg-surface)',
  },
  // 警示中级
  attention: {
    main: 'var(--severity-mid)',
    light: 'var(--bg-elevated)',
    subtle: 'var(--bg-surface)',
  },
  // 警示高级
  alert: {
    main: 'var(--severity-high)',
    light: 'var(--bg-elevated)',
    subtle: 'var(--bg-surface)',
  },
  // 中性信息层
  neutral: {
    main: 'var(--text-secondary)',
    light: 'var(--text-tertiary)',
    subtle: 'var(--bg-elevated)',
  },
  // 兼容历史分类命名，映射到极简语义色
  violet: {
    main: 'var(--brand-primary)',
    light: 'var(--bg-elevated)',
    subtle: 'var(--bg-surface)',
  },
  cyan: {
    main: 'var(--accent-brand)',
    light: 'var(--bg-elevated)',
    subtle: 'var(--bg-surface)',
  },
  pink: {
    main: 'var(--severity-mid)',
    light: 'var(--bg-elevated)',
    subtle: 'var(--bg-surface)',
  },
} as const;

// ============ 字体层级系统 ============
/**
 * 标题：18-22px (主标题)
 * 正文：14-16px (正文、按钮)
 * 辅助：12-13px (标签、提示、时间)
 * 行高：正文 1.5-1.7，标题 1.2-1.4
 */
export const TYPOGRAPHY = {
  // 标题层级
  heading: {
    h1: { size: '22px', weight: '600', lineHeight: '1.3' },
    h2: { size: '20px', weight: '600', lineHeight: '1.3' },
    h3: { size: '18px', weight: '600', lineHeight: '1.4' },
  },
  // 正文层级
  body: {
    large: { size: '16px', weight: '400', lineHeight: '1.6' },
    default: { size: '14px', weight: '400', lineHeight: '1.6' },
  },
  // 辅助信息层级
  caption: {
    default: { size: '13px', weight: '400', lineHeight: '1.5' },
    small: { size: '12px', weight: '400', lineHeight: '1.4' },
  },
} as const;

// ============ 间距系统 (基于4px网格) ============
export const SPACING = {
  xs: SHARED['space-1'],
  sm: SHARED['space-2'],
  md: SHARED['space-3'],
  lg: SHARED['space-4'],
  xl: SHARED['space-5'],
  '2xl': SHARED['space-6'],
  '3xl': SHARED['space-8'],
  '4xl': SHARED['space-10'],
} as const;

// ============ 阴影层级 (克制柔和) ============
/**
 * 避免强阴影，使用轻盈、柔和的层次感
 */
export const SHADOWS = {
  // 卡片基础阴影（脱离 token，避免依赖已删除的 shadow 分组）
  card: {
    light: '0 1px 3px 0 rgba(90, 60, 30, 0.10), 0 6px 18px -8px rgba(90, 60, 30, 0.18)',
    dark: '0 1px 3px 0 rgba(90, 60, 30, 0.10), 0 6px 18px -8px rgba(90, 60, 30, 0.18)',
  },
  // 卡片悬浮阴影（交互）
  cardHover: {
    light: '0 10px 26px -12px rgba(90, 60, 30, 0.26), 0 0 0 1px rgba(90, 60, 30, 0.10)',
    dark: '0 10px 26px -12px rgba(90, 60, 30, 0.26), 0 0 0 1px rgba(90, 60, 30, 0.10)',
  },
  // Tooltip/弹窗阴影
  elevated: {
    light: '0 14px 34px -16px rgba(58, 44, 30, 0.30)',
    dark: '0 14px 34px -16px rgba(58, 44, 30, 0.30)',
  },
} as const;

// ============ 过渡动画时长与动效体系 ============
export const TRANSITIONS = {
  fast: SHARED['motion-duration-fast'],
  default: SHARED['motion-duration-normal'],
  slow: SHARED['motion-duration-slow'],
  ease: SHARED['motion-easing-out'],
} as const;

export const MOTION = {
  duration: {
    instant: '0ms',
    fast: SHARED['motion-duration-fast'],   // 瞬发反馈
    normal: SHARED['motion-duration-normal'], // 标准过渡
    slow: SHARED['motion-duration-slow'],   // 深度引导
    xslow: '600ms',  // 大容器/页面级引导
  },
  easing: {
    standard: SHARED['motion-easing-out'], 
    soft: SHARED['motion-easing-spring'],
  }
} as const;

// ============ 最小可点击区域 ============
export const INTERACTION = {
  minTouchTarget: SHARED['interaction-min-touch-target'], // 符合WCAG可访问性标准
  buttonHeight: {
    sm: SHARED['interaction-button-height-sm'],
    md: SHARED['interaction-button-height-md'],
    lg: SHARED['interaction-button-height-lg'],
  },
} as const;

// ============ 导出类型 ============
export type BorderRadius = keyof typeof BORDER_RADIUS;
export type ColorVariant = keyof typeof COLORS;
export type TypographyLevel = keyof typeof TYPOGRAPHY;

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

// ============ 低饱和度柔和配色系统 ============
/**
 * 所有颜色均采用低饱和度、中明度策略
 * 避免纯色和高对比撞色，传达平静与可信赖
 */
export const COLORS = {
  // 安全感绿（正向状态）- 低饱和度
  safe: {
    main: SHARED['design-colors-safe-main'],      // 柔和绿 #55b37b
    light: SHARED['design-colors-safe-light'],     // 浅绿背景
    subtle: SHARED['design-colors-safe-subtle'],    // 极浅绿
  },
  // 信任蓝（系统主色）- 低饱和度
  trust: {
    main: SHARED['design-colors-trust-main'],      // 柔和蓝 #5b8dd6
    light: SHARED['design-colors-trust-light'],     // 浅蓝背景
    subtle: SHARED['design-colors-trust-subtle'],    // 极浅蓝
  },
  // 关注橙（需要注意）- 低饱和度
  attention: {
    main: SHARED['design-colors-attention-main'],       // 柔和橙黄 #d9a04f
    light: SHARED['design-colors-attention-light'],      // 浅橙背景
    subtle: SHARED['design-colors-attention-subtle'],     // 极浅橙
  },
  // 警示红（需要干预）- 降低侵略性
  alert: {
    main: SHARED['design-colors-alert-main'],        // 柔和红 #d66b5f
    light: SHARED['design-colors-alert-light'],       // 浅红背景
    subtle: SHARED['design-colors-alert-subtle'],      // 极浅红
  },
  // 中性灰（信息层级）
  neutral: {
    main: SHARED['design-colors-neutral-main'],      // 深灰蓝
    light: SHARED['design-colors-neutral-light'],     // 中灰
    subtle: SHARED['design-colors-neutral-subtle'],    // 浅灰背景
  },
  // 紫系（测评类别区分）
  violet: {
    main: SHARED['design-colors-violet-main'],      // 柔和紫 #8b78c9
    light: SHARED['design-colors-violet-light'],
    subtle: SHARED['design-colors-violet-subtle'],
  },
  cyan: {
    main: SHARED['design-colors-cyan-main'],      // 柔和青 #4bb8c9
    light: SHARED['design-colors-cyan-light'],
    subtle: SHARED['design-colors-cyan-subtle'],
  },
  pink: {
    main: SHARED['design-colors-pink-main'],      // 柔和粉 #d678ab
    light: SHARED['design-colors-pink-light'],
    subtle: SHARED['design-colors-pink-subtle'],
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
  // 卡片基础阴影
  card: {
    light: TOKENS.light['shadow-card'],
    dark: TOKENS.dark['shadow-card'],
  },
  // 卡片悬浮阴影（交互）
  cardHover: {
    light: TOKENS.light['shadow-card-hover'],
    dark: TOKENS.dark['shadow-card-hover'],
  },
  // Tooltip/弹窗阴影
  elevated: {
    light: TOKENS.light['shadow-elevated'],
    dark: TOKENS.dark['shadow-elevated'],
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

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
  xs: SHARED['radius-xs'],
  sm: SHARED['radius-sm'],
  md: SHARED['radius-md'],
  lg: SHARED['radius-lg'],
  xl: SHARED['radius-xl'],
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
 * 字体层级不在本文件定义。
 *
 * 这里曾有一份硬编码的 TYPOGRAPHY 常量（heading/body/caption），它从未被任何代码引用，
 * 且与真实来源自相矛盾：它声明 body.default = 14px，而 tokens.json 的 body 是 16px；
 * 它声明 caption.default = 13px，而 meta token 是 14px。属于典型的「第二真相源」，
 * 已于本次排版层级治理中删除。
 *
 * 字号与行高的唯一来源：
 *   tokens/tokens.json → shared.typography.{size,line-height}
 *   → src/generated/tokens.css（CSS 变量）
 *   → src/styles/utilities-typography.css（.text-token-* 语义工具类）
 *
 * 需要新增字号时，改 tokens.json，不要在本文件里写死数值。
 */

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
 * 避免强阴影，使用轻盈、柔和的层次感。
 *
 * 历史说明：这里曾经三个档位全部硬编码为 'none'，注释写着「避免依赖已删除的 shadow 分组」——
 * 即 shadow 分组曾被从 tokens.json 中删掉，导致这层只能退化成 none。现已把完整的阴影协议
 * （card / card-hover / action-card-hover / button-hover-glow / message-user / toast /
 * stat-indicator / tooltip）迁回 tokens.json 的 shared.shadow，并受 token:check 保护，
 * 因此这里恢复为真实 token 引用。
 */
export const SHADOWS = {
  // 卡片基础阴影
  card: {
    light: 'var(--shadow-card)',
  },
  // 卡片悬浮阴影（交互）
  cardHover: {
    light: 'var(--shadow-card-hover)',
  },
  // Tooltip/弹窗阴影
  elevated: {
    light: 'var(--shadow-tooltip)',
  },
} as const;

// ============ 语义状态色 ============
/**
 * 通用 UI 反馈状态色（成功 / 警告 / 危险 / 信息）。
 *
 * 与 COLORS 里的 severity 分层是两个不同语义：
 * - severity-* 表达「心理风险等级」（业务语义，来源于量表得分）
 * - status-*   表达「界面反馈状态」（交互语义，用于提示、校验、Toast）
 *
 * 两者在 success/warning/danger 三个色相上刻意共用同一来源（shared.design-colors.crisis），
 * 避免出现第二真相源；info 是本次新增的补充色相。
 */
export const STATUS_COLORS = {
  success: { main: 'var(--status-success)', bg: 'var(--status-success-bg)' },
  warning: { main: 'var(--status-warning)', bg: 'var(--status-warning-bg)' },
  danger: { main: 'var(--status-danger)', bg: 'var(--status-danger-bg)' },
  info: { main: 'var(--status-info)', bg: 'var(--status-info-bg)' },
} as const;

// ============ 头像尺寸 ============
export const AVATAR_SIZE = {
  xs: SHARED['avatar-size-xs'],
  sm: SHARED['avatar-size-sm'],
  md: SHARED['avatar-size-md'],
  lg: SHARED['avatar-size-lg'],
  xl: SHARED['avatar-size-xl'],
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
export type StatusVariant = keyof typeof STATUS_COLORS;
export type AvatarSize = keyof typeof AVATAR_SIZE;

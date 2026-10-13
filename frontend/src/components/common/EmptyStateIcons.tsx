import type { ReactNode } from 'react';

/**
 * 空态专用「暖」图标集。
 *
 * 为什么不直接用 lucide：
 * lucide 是统一 2px 描边 + 无填充的几何造型，放在空态里偏冷、偏"报错感"。
 * 这里全部采用**双色调（duotone）**画法——同一形状叠一层 `fillOpacity` 很低的
 * `currentColor` 填充 + 一层描边。颜色完全继承 `currentColor`，所以图标色由
 * `EmptyState` 的 `text-*` 决定，不在这里写死任何色值。
 *
 * 契约：所有图标都只接受 `{ className, strokeWidth }`，与 `EmptyState` 的
 * `icon` prop 兼容（lucide 图标同样满足该签名，两者可混用）。
 */
export interface WarmIconProps {
  className?: string;
  strokeWidth?: number;
}

interface WarmIconBaseProps extends WarmIconProps {
  children: ReactNode;
}

/** 统一的外壳：24 网格、圆角线帽、双色调填充基准。 */
function WarmIconBase({ className, strokeWidth = 1.5, children }: WarmIconBaseProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** 会话为空：两个叠在一起的柔和对话气泡。 */
export function WarmChatIcon({ className, strokeWidth }: WarmIconProps) {
  return (
    <WarmIconBase className={className} strokeWidth={strokeWidth}>
      <rect x="2.75" y="4.25" width="12.5" height="9.5" rx="4.25" fill="currentColor" fillOpacity="0.18" />
      <rect x="8.75" y="10.25" width="12.5" height="9.5" rx="4.25" fill="currentColor" fillOpacity="0.12" />
    </WarmIconBase>
  );
}

/** 无用户 / 无可见学生：圆头 + 柔和肩线。 */
export function WarmPeopleIcon({ className, strokeWidth }: WarmIconProps) {
  return (
    <WarmIconBase className={className} strokeWidth={strokeWidth}>
      <circle cx="12" cy="8.2" r="3.6" fill="currentColor" fillOpacity="0.18" />
      <path d="M5.4 19.6a6.6 6.6 0 0 1 13.2 0z" fill="currentColor" fillOpacity="0.18" />
    </WarmIconBase>
  );
}

/** 审计 / 权限记录：带对勾的圆角盾牌。 */
export function WarmShieldIcon({ className, strokeWidth }: WarmIconProps) {
  return (
    <WarmIconBase className={className} strokeWidth={strokeWidth}>
      <path
        d="M12 3.6l6.4 2.5a.8.8 0 0 1 .5.75v5.05c0 3.9-2.7 7.05-6.9 8.1-4.2-1.05-6.9-4.2-6.9-8.1V6.85a.8.8 0 0 1 .5-.75z"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path d="M9.1 12.1l2.1 2.1 3.7-3.9" />
    </WarmIconBase>
  );
}

/** 无数据 / 分析为空：三根渐高的圆角柱。 */
export function WarmTrendIcon({ className, strokeWidth }: WarmIconProps) {
  return (
    <WarmIconBase className={className} strokeWidth={strokeWidth}>
      <rect x="3.5" y="13.5" width="4" height="7" rx="2" fill="currentColor" fillOpacity="0.18" />
      <rect x="10" y="9.5" width="4" height="11" rx="2" fill="currentColor" fillOpacity="0.18" />
      <rect x="16.5" y="5.5" width="4" height="15" rx="2" fill="currentColor" fillOpacity="0.18" />
    </WarmIconBase>
  );
}

/** 量表 / 记录为空：一张带横线的圆角便签。 */
export function WarmNoteIcon({ className, strokeWidth }: WarmIconProps) {
  return (
    <WarmIconBase className={className} strokeWidth={strokeWidth}>
      <rect x="4.5" y="3.5" width="15" height="17" rx="4" fill="currentColor" fillOpacity="0.18" />
      <path d="M8.5 9.5h7M8.5 13h7M8.5 16.5h4" />
    </WarmIconBase>
  );
}

/** 量表不存在 / 题目加载失败：柔和的问号圆牌。 */
export function WarmQuestionIcon({ className, strokeWidth }: WarmIconProps) {
  return (
    <WarmIconBase className={className} strokeWidth={strokeWidth}>
      <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.18" />
      <path d="M9.5 9.7a2.6 2.6 0 1 1 3.6 2.4c-.8.35-1.1 1-1.1 1.8v.35" />
      <circle cx="12" cy="17" r="1" fill="currentColor" stroke="none" />
    </WarmIconBase>
  );
}

/** 加载失败 / 异常：柔和的感叹号圆牌（刻意不用尖锐三角，降低警报感）。 */
export function WarmAlertIcon({ className, strokeWidth }: WarmIconProps) {
  return (
    <WarmIconBase className={className} strokeWidth={strokeWidth}>
      <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.18" />
      <path d="M12 7.8v4.6" />
      <circle cx="12" cy="15.9" r="1" fill="currentColor" stroke="none" />
    </WarmIconBase>
  );
}

/** 兜底默认：一片叶子。比通用图标更有温度，也贴合心理健康语境。 */
export function WarmLeafIcon({ className, strokeWidth }: WarmIconProps) {
  return (
    <WarmIconBase className={className} strokeWidth={strokeWidth}>
      <path
        d="M20.2 3.8c-9.6 0-15.7 5.4-15.7 13.3 0 .8.05 1.5.15 2.1.6.1 1.3.15 2.1.15 7.9 0 13.45-6.1 13.45-15.55z"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path d="M8.5 18.5c2-5 5.5-8.2 8.8-9.6" />
    </WarmIconBase>
  );
}

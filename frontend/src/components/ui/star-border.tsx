import type { ReactNode } from 'react';
import './star-border.css';

/**
 * StarBorder —— 边缘有两颗星光循环掠过的描边容器（改编自 React Bits `StarBorder`）。
 *
 * 只负责「边」：内容与内边距由调用方放进 `children`（通常是一个按钮/链接）。
 * 星光颜色走 `color`（传 token 的 CSS 变量即可），速度 `speed`（如 `'6s'`）。
 * reduced-motion 下星光隐藏（见 css）。
 */
interface StarBorderProps {
  children: ReactNode;
  color?: string;
  speed?: string;
  className?: string;
}

export function StarBorder({ children, color = 'var(--accent-positive)', speed = '6s', className }: StarBorderProps) {
  return (
    <span
      className={`star-border${className ? ` ${className}` : ''}`}
      style={{ '--star-color': color, '--star-speed': speed } as React.CSSProperties}
    >
      <span aria-hidden className="star-border__glow star-border__glow--bottom" />
      <span aria-hidden className="star-border__glow star-border__glow--top" />
      <span className="star-border__inner">{children}</span>
    </span>
  );
}

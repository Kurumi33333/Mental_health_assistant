import { useRef, type ReactNode } from 'react';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

/**
 * HoloCard —— 随指针倾斜、表面有全息虹彩反光的卡片（灵感来自 React Bits `HoloCard`）。
 *
 * 指针位置驱动四个 CSS 变量（`--rx/--ry` 倾角，`--mx/--my` 高光位置），
 * 全部直接写 DOM，不走 React state。离开时平滑回正。
 * 虹彩层用 `conic-gradient` + `color-dodge` 叠在内容之上，`pointer-events: none`。
 * reduced-motion：不倾斜，只保留静态高光。
 *
 * - 卡面底色 / 边框 / 文字由调用方类名决定；虹彩色相固定（装饰性，不承载语义）。
 * - `onEnter()` 指针进入时回调（调用方接音效）。
 */
interface HoloCardProps {
  children: ReactNode;
  className?: string;
  /** 最大倾角（度） */
  tilt?: number;
  onEnter?: () => void;
}

export function HoloCard({ children, className, tilt = 12, onEnter }: HoloCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { prefersReducedMotion } = useMotionPreferences();

  const set = (rx: number, ry: number, mx: number, my: number, glow: number) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', `${rx}deg`);
    el.style.setProperty('--ry', `${ry}deg`);
    el.style.setProperty('--mx', `${mx}%`);
    el.style.setProperty('--my', `${my}%`);
    el.style.setProperty('--glow', String(glow));
  };

  return (
    <div
      ref={ref}
      className={`relative [transform-style:preserve-3d] ${className ?? ''}`}
      style={{
        transform: 'perspective(900px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))',
        transition: 'transform 220ms ease-out',
        ['--mx' as string]: '50%',
        ['--my' as string]: '30%',
        ['--glow' as string]: 0.35,
      }}
      onPointerEnter={onEnter}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        set(
          prefersReducedMotion ? 0 : (0.5 - py) * tilt * 2,
          prefersReducedMotion ? 0 : (px - 0.5) * tilt * 2,
          px * 100,
          py * 100,
          1,
        );
      }}
      onPointerLeave={() => set(0, 0, 50, 30, 0.35)}
    >
      {children}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] mix-blend-color-dodge"
        style={{
          opacity: 'calc(var(--glow) * 0.55)',
          background:
            'radial-gradient(circle at var(--mx) var(--my), rgba(255,255,255,0.9), transparent 38%), conic-gradient(from 180deg at var(--mx) var(--my), #ff9ad5, #ffd29a, #b6ff9a, #9ae6ff, #c39aff, #ff9ad5)',
          transition: 'opacity 220ms ease-out',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{
          opacity: 'calc(var(--glow) * 0.5)',
          background: 'linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.55) 50%, transparent 70%)',
          mixBlendMode: 'overlay',
        }}
      />
    </div>
  );
}

import { useState, type ComponentType } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

/**
 * PeekRating —— 评分图标会「探头」的评分条（灵感来自 React Bits `PeekRating`）。
 *
 * 指针划过时，被指的图标和它左边的所有图标依次向上探出一截（带时差的弹簧），
 * 像一排小家伙探头张望；点击后 ≤ value 的图标保持点亮。`role="radiogroup"`，←→ 调整。
 * reduced-motion：不位移，仅换色。
 *
 * - 图标由调用方传入（lucide 即可）；点亮色 `activeClassName`、未点亮 `idleClassName`。
 * - `onPeek(i)`：划过第 i 个时回调（接「气泡」音效）；`onChange(v)`：点击确定。
 */
interface PeekRatingProps {
  value: number;
  onChange: (value: number) => void;
  max?: number;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  ariaLabel: string;
  className?: string;
  activeClassName?: string;
  idleClassName?: string;
  onPeek?: (index: number) => void;
}

export function PeekRating({
  value,
  onChange,
  max = 5,
  icon: Icon,
  ariaLabel,
  className,
  activeClassName = 'text-[color:var(--text-brand)]',
  idleClassName = 'text-[color-mix(in_srgb,var(--text-tertiary)_60%,transparent)]',
  onPeek,
}: PeekRatingProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn('flex items-end gap-1.5', className)}
      onPointerLeave={() => setHover(0)}
    >
      {Array.from({ length: max }, (_, i) => {
        const n = i + 1;
        const lifted = hover >= n;
        return (
          <motion.button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} / ${max}`}
            data-sound="off"
            tabIndex={value === n || (!value && n === 1) ? 0 : -1}
            animate={prefersReducedMotion ? undefined : { y: lifted ? -10 : 0, scale: lifted ? 1.12 : 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 15, delay: lifted ? (n - 1) * 0.025 : 0 }}
            onPointerEnter={() => {
              setHover(n);
              onPeek?.(i);
            }}
            onClick={() => onChange(n)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                e.preventDefault();
                onChange(Math.min(max, (value || 0) + 1));
              } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                e.preventDefault();
                onChange(Math.max(1, (value || 2) - 1));
              }
            }}
            className="rounded-full p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--text-brand)_40%,transparent)]"
          >
            <Icon
              className={cn('h-7 w-7 transition-colors motion-duration-normal', n <= shown ? activeClassName : idleClassName)}
              strokeWidth={1.75}
            />
          </motion.button>
        );
      })}
    </div>
  );
}

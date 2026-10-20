import { useId } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

/**
 * JellyRadio —— 选中指示块像果冻一样弹过去的单选组（灵感来自 React Bits `JellyRadio`）。
 *
 * 指示块用 framer 的 `layoutId` 在选项之间滑动，弹簧阻尼取得很低，所以落位时会有明显的
 * 过冲与回弹；按下时选项整体压扁。`role="radiogroup"`，支持 ←→ 切换。
 * reduced-motion：瞬移，无弹性。
 *
 * - 颜色由类名决定（`indicatorClassName` 控指示块、`optionClassName` 控选项）。
 * - `onSelect(value)` 在用户切换时回调（调用方接「果冻」音效）。
 */
export interface JellyOption {
  value: string;
  label: string;
}

interface JellyRadioProps {
  options: JellyOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  className?: string;
  optionClassName?: string;
  indicatorClassName?: string;
  onSelect?: (value: string) => void;
}

export function JellyRadio({
  options,
  value,
  onChange,
  ariaLabel,
  className,
  optionClassName,
  indicatorClassName,
  onSelect,
}: JellyRadioProps) {
  const id = useId();
  const { prefersReducedMotion } = useMotionPreferences();

  const pick = (v: string) => {
    if (v === value) return;
    onChange(v);
    onSelect?.(v);
  };

  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cn('flex flex-wrap gap-2', className)}>
      {options.map((opt, i) => {
        const checked = opt.value === value;
        return (
          <motion.button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            data-sound="off"
            whileTap={prefersReducedMotion ? undefined : { scale: 0.9, scaleX: 1.06 }}
            transition={{ type: 'spring', stiffness: 600, damping: 16 }}
            onClick={() => pick(opt.value)}
            onKeyDown={(e) => {
              const dir =
                e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
              if (!dir) return;
              e.preventDefault();
              const n = (i + dir + options.length) % options.length;
              pick(options[n].value);
              (e.currentTarget.parentElement?.children[n] as HTMLElement | undefined)?.focus();
            }}
            className={cn(
              'relative rounded-[var(--radius-pill)] px-4 py-2 text-token-meta font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--text-brand)_40%,transparent)]',
              optionClassName,
            )}
          >
            {checked ? (
              <motion.span
                layoutId={`${id}-jelly`}
                aria-hidden
                className={cn('absolute inset-0 rounded-[var(--radius-pill)]', indicatorClassName)}
                transition={
                  prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 11, mass: 0.9 }
                }
              />
            ) : null}
            <span className="relative">{opt.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

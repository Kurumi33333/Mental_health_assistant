import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

/**
 * SpringCheck —— 勾选时「弹」一下的复选框（灵感来自 React Bits `SpringCheck`）。
 *
 * 选中时方框被压扁再弹回，对勾用弹簧画出来（`pathLength`，会略微过冲）。
 * 原生语义：`role="checkbox"` + `aria-checked`，空格 / 点击切换。
 * reduced-motion：无弹性，对勾直接出现。
 *
 * - `onToggle(checked)`：切换后回调（调用方接「弹簧 / 成功」音效）。
 */
interface SpringCheckProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  className?: string;
  onToggle?: (checked: boolean) => void;
}

export function SpringCheck({ checked, onChange, label, className, onToggle }: SpringCheckProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const spring = prefersReducedMotion ? { duration: 0 } : { type: 'spring' as const, stiffness: 520, damping: 13 };

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      data-sound="off"
      onClick={() => {
        onChange(!checked);
        onToggle?.(!checked);
      }}
      className={cn(
        'group flex items-center gap-3 rounded-[var(--radius-md)] py-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--text-brand)_40%,transparent)]',
        className,
      )}
    >
      <motion.span
        animate={{ scale: checked && !prefersReducedMotion ? [1, 0.8, 1.14, 1] : 1 }}
        transition={{ duration: 0.38 }}
        className={cn(
          'flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] border-2 transition-colors motion-duration-normal',
          checked
            ? 'border-[color:var(--text-brand)] bg-[color:var(--text-brand)]'
            : 'border-[color-mix(in_srgb,var(--text-tertiary)_50%,transparent)] bg-transparent group-hover:border-[color:var(--text-brand)]',
        )}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="white"
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <motion.path
            d="M5 12.5 L10 17.5 L19 7"
            initial={false}
            animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            transition={spring}
          />
        </svg>
      </motion.span>
      <span
        className={cn(
          'text-token-body transition-colors motion-duration-normal',
          checked ? 'text-[color:var(--text-primary)]' : 'text-[color:var(--text-secondary)]',
        )}
      >
        {label}
      </span>
    </button>
  );
}

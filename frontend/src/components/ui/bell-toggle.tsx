import { useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, BellOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { FRAMER_MOTION } from '@/lib/motion-config';

/**
 * BellToggle —— 开启时铃铛会摇一摇的开关（灵感来自 React Bits `BellToggle`）。
 *
 * 拨到「开」：旋钮滑过去，铃铛绕顶部以衰减的幅度摆动几下；拨到「关」：铃铛划掉并静止。
 * `role="switch"`。reduced-motion：不摆动。
 *
 * - `onToggle(on)`：切换后回调（调用方接铃声 / 关闭音）。
 */
interface BellToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  className?: string;
  onToggle?: (on: boolean) => void;
}

export function BellToggle({ checked, onChange, label, className, onToggle }: BellToggleProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const [ring, setRing] = useState(0);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-sound="off"
      onClick={() => {
        onChange(!checked);
        if (!checked) setRing((n) => n + 1);
        onToggle?.(!checked);
      }}
      className={cn(
        'relative inline-flex h-10 w-[4.5rem] shrink-0 items-center rounded-full border p-1 transition-colors motion-duration-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--text-brand)_40%,transparent)]',
        checked
          ? 'border-[color:var(--text-brand)] bg-[color-mix(in_srgb,var(--text-brand)_15%,transparent)]'
          : 'border-[color-mix(in_srgb,var(--text-tertiary)_40%,transparent)] bg-transparent',
        className,
      )}
    >
      <motion.span
        animate={{ x: checked ? 32 : 0 }}
        transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 22 }}
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-full shadow-soft',
          checked
            ? 'bg-[color:var(--text-brand)] text-white'
            : 'bg-[color:var(--palette-warm-surface)] text-[color:var(--text-tertiary)]',
        )}
      >
        <motion.span
          key={ring}
          style={{ transformOrigin: '50% 12%' }}
          animate={prefersReducedMotion || !checked ? { rotate: 0 } : { rotate: [0, -24, 20, -14, 9, -4, 0] }}
          transition={{ duration: 0.9, ease: FRAMER_MOTION.easing.gentle }}
          className="inline-flex"
        >
          {checked ? <Bell className="h-4 w-4" strokeWidth={2} /> : <BellOff className="h-4 w-4" strokeWidth={2} />}
        </motion.span>
      </motion.span>
    </button>
  );
}

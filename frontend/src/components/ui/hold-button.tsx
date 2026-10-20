import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * HoldButton —— 按住一段时间才触发（改编自 React Bits `HoldButton`）。
 *
 * 用在「需要一点郑重感」的动作上：按住期间一层填充从左到右漫上来，
 * 填满即触发 `onComplete`；中途松手则填充回退并 `onCancel`。
 *
 * - 填充进度直接写 DOM（rAF + CSS 变量），不走 React state，按住时不会重渲染。
 * - 键盘：按住 Space / Enter 等价于按住指针；`aria-describedby` 由调用方提供说明文案。
 * - `onProgress(p)`（0..1）每帧回调 —— 调用方接「蓄力音」；`onStart` / `onCancel` / `onComplete` 对应收尾。
 * - 颜色全部来自类名 / token，组件内部不写色值。
 */
interface HoldButtonProps {
  children: ReactNode;
  /** 完成后显示的内容（缺省沿用 children） */
  doneLabel?: ReactNode;
  holdMs?: number;
  className?: string;
  fillClassName?: string;
  disabled?: boolean;
  onStart?: () => void;
  onProgress?: (p: number) => void;
  onCancel?: () => void;
  onComplete?: () => void;
  ariaDescribedBy?: string;
}

export function HoldButton({
  children,
  doneLabel,
  holdMs = 1100,
  className,
  fillClassName,
  disabled,
  onStart,
  onProgress,
  onCancel,
  onComplete,
  ariaDescribedBy,
}: HoldButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const rafRef = useRef(0);
  const startRef = useRef(0);
  const holdingRef = useRef(false);
  const [done, setDone] = useState(false);
  const cb = useRef({ onStart, onProgress, onCancel, onComplete });
  useEffect(() => {
    cb.current = { onStart, onProgress, onCancel, onComplete };
  });

  const setFill = (p: number) => btnRef.current?.style.setProperty('--hold', String(p));

  const stop = useCallback((completed: boolean) => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    cancelAnimationFrame(rafRef.current);
    if (completed) {
      setFill(1);
      setDone(true);
      cb.current.onComplete?.();
    } else {
      setFill(0);
      cb.current.onCancel?.();
    }
  }, []);

  const begin = useCallback(() => {
    if (disabled || done || holdingRef.current) return;
    holdingRef.current = true;
    startRef.current = performance.now();
    cb.current.onStart?.();
    const loop = (now: number) => {
      const p = Math.min(1, (now - startRef.current) / holdMs);
      setFill(p);
      cb.current.onProgress?.(p);
      if (p >= 1) stop(true);
      else rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, [disabled, done, holdMs, stop]);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  return (
    <button
      ref={btnRef}
      type="button"
      disabled={disabled}
      aria-describedby={ariaDescribedBy}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        begin();
      }}
      onPointerUp={() => stop(false)}
      onPointerCancel={() => stop(false)}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          begin();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') stop(false);
      }}
      onBlur={() => stop(false)}
      data-sound="off"
      className={cn(
        'relative inline-flex select-none items-center justify-center overflow-hidden touch-none',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--text-brand)_40%,transparent)]',
        className,
      )}
      style={{ ['--hold' as string]: 0 }}
    >
      <span
        aria-hidden
        className={cn('absolute inset-0 origin-left', fillClassName ?? 'bg-[color-mix(in_srgb,var(--accent-positive)_55%,transparent)]')}
        style={{ transform: 'scaleX(var(--hold))' }}
      />
      <span className="relative">{done && doneLabel ? doneLabel : children}</span>
    </button>
  );
}

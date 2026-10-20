import { useCallback, useEffect, useRef, useState, type ElementType } from 'react';
import { useInView } from 'framer-motion';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

/**
 * ShuffleText —— 字符乱码滚动后逐个「落定」（灵感来自 React Bits `Shuffle`）。
 *
 * 每个字符先在字符集里快速乱跳，再按从左到右的顺序依次定格成目标字。
 * 进入视口自动播一次；`replayOnHover` 时悬停可重播。
 *
 * - 直接改 DOM 文本（rAF），不走 React state：一行字 20 个字符 × 60fps 的 setState 太浪费。
 * - 无障碍：外层 `aria-label` 给完整文案，字符 span 全部 `aria-hidden`。
 * - reduced-motion：直接显示终态。
 * - `onScramble()` 每个乱跳帧回调一次（调用方接音效，自行限流），`onDone()` 全部落定后回调。
 */
interface ShuffleTextProps {
  text: string;
  as?: ElementType;
  className?: string;
  charset?: string;
  /** 每个字符乱跳的总时长（毫秒） */
  scrambleMs?: number;
  /** 相邻字符落定的间隔（毫秒） */
  staggerMs?: number;
  replayOnHover?: boolean;
  onScramble?: () => void;
  onDone?: () => void;
}

const DEFAULT_CHARSET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export function ShuffleText({
  text,
  as: Tag = 'span',
  className,
  charset = DEFAULT_CHARSET,
  scrambleMs = 520,
  staggerMs = 55,
  replayOnHover = false,
  onScramble,
  onDone,
}: ShuffleTextProps) {
  const rootRef = useRef<HTMLElement>(null);
  const cellsRef = useRef<Array<HTMLSpanElement | null>>([]);
  const rafRef = useRef(0);
  const inView = useInView(rootRef, { amount: 0.6 });
  const { prefersReducedMotion } = useMotionPreferences();
  const cbRef = useRef({ onScramble, onDone });
  useEffect(() => {
    cbRef.current = { onScramble, onDone };
  });

  const [started, setStarted] = useState(false);
  const chars = Array.from(text);

  const run = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    setStarted(true);
    const start = performance.now();
    let lastSound = 0;
    const tick = (now: number) => {
      const elapsed = now - start;
      let settled = 0;
      chars.forEach((ch, i) => {
        const cell = cellsRef.current[i];
        if (!cell) return;
        if (ch === ' ') {
          settled++;
          return;
        }
        const doneAt = scrambleMs + i * staggerMs;
        if (elapsed >= doneAt) {
          cell.textContent = ch;
          settled++;
        } else {
          cell.textContent = charset[Math.floor(Math.random() * charset.length)];
        }
      });
      if (now - lastSound > 40) {
        lastSound = now;
        cbRef.current.onScramble?.();
      }
      if (settled < chars.length) rafRef.current = requestAnimationFrame(tick);
      else cbRef.current.onDone?.();
    };
    rafRef.current = requestAnimationFrame(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, charset, scrambleMs, staggerMs]);

  useEffect(() => {
    if (!inView || prefersReducedMotion) return;
    run();
    const cells = cellsRef.current;
    return () => {
      // 离开视口：打断乱码并落定到终值；再次进入会重新播放（可逆）
      cancelAnimationFrame(rafRef.current);
      Array.from(text).forEach((ch, i) => {
        const cell = cells[i];
        if (cell) cell.textContent = ch;
      });
    };
  }, [inView, prefersReducedMotion, run, text]);

  return (
    <Tag
      ref={rootRef}
      aria-label={text}
      className={className}
      style={{ opacity: started || prefersReducedMotion ? 1 : 0 }}
      onPointerEnter={replayOnHover && !prefersReducedMotion ? run : undefined}
    >
      {chars.map((ch, i) => (
        <span
          key={i}
          aria-hidden
          ref={(el) => {
            cellsRef.current[i] = el;
          }}
          className="inline-block whitespace-pre"
        >
          {ch}
        </span>
      ))}
    </Tag>
  );
}

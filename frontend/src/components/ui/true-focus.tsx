import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

/**
 * TrueFocus —— 一排词里「对焦」在某一个词上，其余词虚化（改编自 React Bits `TrueFocus`）。
 *
 * 取景框（四个角标）以弹簧移动到当前词；其余词 blur。自动轮播，悬停某个词则对焦它并暂停。
 * 离屏暂停轮播；reduced-motion 下不轮播也不虚化，仅静态显示全部词。
 *
 * - 取景框颜色走 `--text-brand`，由类名 / token 控制，不写死。
 * - `onFocusChange(i)`：焦点移到第 i 个词时回调（调用方接音效）。
 */
interface TrueFocusProps {
  words: string[];
  className?: string;
  wordClassName?: string;
  /** 自动轮播间隔（毫秒） */
  intervalMs?: number;
  blur?: number;
  onFocusChange?: (index: number) => void;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function TrueFocus({
  words,
  className,
  wordClassName,
  intervalMs = 2200,
  blur = 5,
  onFocusChange,
}: TrueFocusProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const rootRef = useRef<HTMLDivElement>(null);
  const wordRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const inView = useInView(rootRef, { amount: 0.5 });
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [rect, setRect] = useState<Rect | null>(null);
  const cbRef = useRef(onFocusChange);
  useEffect(() => {
    cbRef.current = onFocusChange;
  });

  useEffect(() => {
    if (prefersReducedMotion || paused || !inView) return;
    const id = window.setInterval(() => setActive((i) => (i + 1) % words.length), intervalMs);
    return () => window.clearInterval(id);
  }, [prefersReducedMotion, paused, inView, intervalMs, words.length]);

  // 量取当前词的矩形（含视口变化后重量）
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const measure = () => {
      const el = wordRefs.current[active];
      if (!el) return;
      const a = root.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      setRect({ x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  }, [active, words]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    cbRef.current?.(active);
  }, [active]);

  const corner = 'absolute h-3 w-3 border-[color:var(--text-brand)]';

  return (
    <div
      ref={rootRef}
      className={`relative flex flex-wrap items-center justify-center gap-x-[0.6em] gap-y-2 ${className ?? ''}`}
    >
      {words.map((word, i) => (
        <span
          key={word}
          ref={(el) => {
            wordRefs.current[i] = el;
          }}
          onPointerEnter={() => {
            setActive(i);
            setPaused(true);
          }}
          onPointerLeave={() => setPaused(false)}
          className={`relative cursor-default px-[0.3em] py-[0.1em] transition-[filter,opacity] motion-duration-slow ${wordClassName ?? ''}`}
          style={{
            filter: prefersReducedMotion || i === active ? 'blur(0px)' : `blur(${blur}px)`,
            opacity: prefersReducedMotion || i === active ? 1 : 0.55,
          }}
        >
          {word}
        </span>
      ))}
      {!prefersReducedMotion && rect ? (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute left-0 top-0"
          initial={false}
          animate={{ x: rect.x - 6, y: rect.y - 4, width: rect.w + 12, height: rect.h + 8 }}
          transition={{ type: 'spring', stiffness: 220, damping: 22 }}
        >
          <span className={`${corner} left-0 top-0 border-l-2 border-t-2`} />
          <span className={`${corner} right-0 top-0 border-r-2 border-t-2`} />
          <span className={`${corner} bottom-0 left-0 border-b-2 border-l-2`} />
          <span className={`${corner} bottom-0 right-0 border-b-2 border-r-2`} />
        </motion.div>
      ) : null}
    </div>
  );
}

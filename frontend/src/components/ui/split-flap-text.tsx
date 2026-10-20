import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import './split-flap-text.css';

/**
 * SplitFlapText —— 机场告示牌式的翻页字牌（灵感来自 React Bits `SplitFlapText`）。
 *
 * 每个字牌从字符表里「哗哗」翻几张后停在目标字上，从左到右依次落定；
 * 每翻一张，牌面上半部做一次下折（CSS 3D），中缝一条细线。
 * 进入视口播一次。reduced-motion：直接显示终态。
 *
 * - 牌面颜色 / 字色 / 字号全部由类名传入（`tileClassName`），组件内部不写。
 * - `onFlap()`：每翻一张回调（调用方接音效，自行限流）；`onDone()`：全部落定。
 */
interface SplitFlapTextProps {
  value: string;
  className?: string;
  tileClassName?: string;
  /** 翻牌字符表（目标字不在表里也会被正确落定） */
  charset?: string;
  /** 每张牌最少翻几次 */
  minFlips?: number;
  flipMs?: number;
  onFlap?: () => void;
  onDone?: () => void;
}

const DEFAULT_CHARSET = '0123456789/:-';

export function SplitFlapText({
  value,
  className,
  tileClassName,
  charset = DEFAULT_CHARSET,
  minFlips = 6,
  flipMs = 70,
  onFlap,
  onDone,
}: SplitFlapTextProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const rootRef = useRef<HTMLSpanElement>(null);
  const inView = useInView(rootRef, { amount: 0.8 });
  const target = Array.from(value);
  const [shown, setShown] = useState<string[]>(() => target.map(() => ' '));
  const [bump, setBump] = useState<number[]>(() => target.map(() => 0));
  const cbRef = useRef({ onFlap, onDone });
  useEffect(() => {
    cbRef.current = { onFlap, onDone };
  });

  useEffect(() => {
    if (!inView || prefersReducedMotion) return;
    const chars = Array.from(value);
    // 每张牌的翻牌次数：越靠右越多，形成「从左到右依次落定」
    const flips = chars.map((_, i) => minFlips + i * 3);
    const counts = chars.map(() => 0);
    const id = window.setInterval(() => {
      let allDone = true;
      let flipped = false;
      const nextChars: string[] = [];
      const nextBump: number[] = [];
      chars.forEach((ch, i) => {
        if (counts[i] < flips[i]) {
          allDone = false;
          counts[i]++;
          flipped = true;
          nextChars[i] = counts[i] === flips[i] ? ch : charset[Math.floor(Math.random() * charset.length)];
          nextBump[i] = 1;
        } else {
          nextChars[i] = ch;
          nextBump[i] = 0;
        }
      });
      setShown(nextChars);
      setBump((prev) => prev.map((v, i) => (nextBump[i] ? v + 1 : v)));
      if (flipped) cbRef.current.onFlap?.();
      if (allDone) {
        window.clearInterval(id);
        cbRef.current.onDone?.();
      }
    }, flipMs);
    return () => {
      window.clearInterval(id);
      // 离开视口：翻牌复位为空白，再次进入重新翻（可逆）
      setShown(Array.from(value).map(() => ' '));
    };
  }, [inView, prefersReducedMotion, value, charset, minFlips, flipMs]);

  return (
    <span ref={rootRef} aria-label={value} role="text" className={`inline-flex gap-[0.08em] ${className ?? ''}`}>
      {target.map((ch, i) => (
        <span
          key={i}
          aria-hidden
          className={`relative inline-flex min-w-[0.78em] items-center justify-center overflow-hidden rounded-[0.12em] px-[0.08em] ${tileClassName ?? ''}`}
        >
          {/* key 随 bump 变化 → 重新挂载，重放 CSS 下折动画 */}
          <span
            key={bump[i]}
            className="split-flap__face inline-block"
            style={{ animation: !prefersReducedMotion && bump[i] ? `split-flap-drop ${flipMs * 1.4}ms ease-out` : undefined }}
          >
            {prefersReducedMotion ? ch : shown[i]}
          </span>
          <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/30" />
        </span>
      ))}
    </span>
  );
}

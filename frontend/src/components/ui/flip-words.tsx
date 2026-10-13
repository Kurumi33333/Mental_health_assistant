import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { MOTION_FOUNDATION } from '@/lib/motion-config';
import { cn } from '@/lib/utils';

export interface FlipWordsProps {
  /** 轮换展示的短语；`words[0]` 同时作为 reduced motion 下的静态文案 */
  words: readonly string[];
  /** 每次轮换的停留时长（毫秒） */
  intervalMs?: number;
  /** 逐字入场的错开间隔（秒） */
  charStaggerSeconds?: number;
  className?: string;
}

/**
 * 文字轮换（改编自 Aceternity `flip-words`）。
 *
 * 相对原版的改动：
 * 1. `motion/react` → **`framer-motion`**（项目约定，见 `REFERENCE.md` §G）。
 * 2. **补上 cleanup**：原版 `useEffect` 里的 `setTimeout` 没有清理，组件卸载后仍会 `setState`。
 * 3. **去掉 `filter: blur(8px)` 与 `scale: 2` 的退场**：中文逐字模糊会糊成一团，
 *    且项目调性「克制」。改为 opacity + 6px 位移。
 * 4. **reduced motion 下完全不轮换**，直接静态渲染 `words[0]`（连定时器都不排）。
 * 5. 用 `Array.from()` 切字，避免把 emoji / 代理对拆坏。
 */
export function FlipWords({
  words,
  intervalMs = 4000,
  charStaggerSeconds = 0.045,
  className,
}: FlipWordsProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion || words.length <= 1) return;

    const timer = window.setTimeout(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, intervalMs);

    return () => window.clearTimeout(timer);
  }, [index, intervalMs, prefersReducedMotion, words.length]);

  if (prefersReducedMotion) {
    return <span className={className}>{words[0] ?? ''}</span>;
  }

  const current = words[index] ?? '';

  return (
    <span className={cn('relative inline-block', className)}>
      {/*
        `mode="wait"` 而非原版的同步叠放：两段文字若同时在场（一段半透明退出、一段半透明进入），
        在**居中标题**上会糊成重影。改为「旧的先走干净、新的再逐字进场」，代价是 ~0.2s 空档，
        换来的是任何时刻只有一段文字可读。
      */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={current}
          className="inline-block whitespace-nowrap"
          exit={{
            opacity: 0,
            y: -MOTION_FOUNDATION.distance.subtleY,
            transition: {
              duration: MOTION_FOUNDATION.time.durationSeconds.fast,
              ease: MOTION_FOUNDATION.easing.gentle,
            },
          }}
        >
          {Array.from(current).map((char, charIndex) => (
            <motion.span
              key={`${char}-${charIndex}`}
              className="inline-block"
              initial={{ opacity: 0, y: MOTION_FOUNDATION.distance.subtleY }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: charIndex * charStaggerSeconds,
                duration: MOTION_FOUNDATION.time.durationSeconds.normal,
                ease: MOTION_FOUNDATION.easing.gentle,
              }}
            >
              {char}
            </motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

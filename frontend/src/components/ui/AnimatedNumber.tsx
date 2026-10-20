import { useEffect, useRef, useState } from 'react';
import { useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { cn } from '@/lib/utils';
import { FRAMER_MOTION } from '@/lib/motion-config';

interface AnimatedNumberProps {
  /** 目标数值 */
  value: number;
  /** 小数位，默认 0 */
  decimals?: number;
  /** 补间时长（秒），默认取 token 的 slow（380ms） */
  durationSeconds?: number;
  className?: string;
  /** 显示值每变化一格回调（p 为 0..1 进度）—— 调用方接「滴答」音效 */
  onTick?: (progress: number) => void;
  /** 滚到终值时回调一次 */
  onDone?: () => void;
}

/**
 * 数字滚动（count-up）。
 *
 * 用于「结果揭晓」类场景：测评分数、连续打卡天数、统计卡指标。
 *
 * 约束：
 * 1. 时长与缓动来自 `FRAMER_MOTION`，**不要在这里另造动效常量**。
 * 2. `prefers-reduced-motion` 下直接渲染终值、不做补间。为此拆成两个组件
 *    —— 条件 Hook 会破坏 Hooks 调用顺序，所以不能在一个组件里 early return。
 * 3. 只负责数字本身。单位、`/ 100`、颜色、字号由调用方在外面拼。
 * 4. 自带 `tabular-nums`：滚动过程中字宽必须等宽，否则整行会左右抖动。
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  durationSeconds,
  className,
  onTick,
  onDone,
}: AnimatedNumberProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <span className={cn('tabular-nums', className)}>{value.toFixed(decimals)}</span>;
  }

  return (
    <CountingNumber
      value={value}
      decimals={decimals}
      durationSeconds={durationSeconds ?? FRAMER_MOTION.duration.slow}
      className={className}
      onTick={onTick}
      onDone={onDone}
    />
  );
}

interface CountingNumberProps {
  value: number;
  decimals: number;
  durationSeconds: number;
  className?: string;
  onTick?: (progress: number) => void;
  onDone?: () => void;
}

function CountingNumber({ value, decimals, durationSeconds, className, onTick, onDone }: CountingNumberProps) {
  // 起点固定为 0：无论组件是首次挂载还是数值后续变化，都从 0 滚到目标值。
  const source = useMotionValue(0);
  const spring = useSpring(source, { duration: durationSeconds * 1000, bounce: 0 });
  const rendered = useTransform(spring, (latest) => latest.toFixed(decimals));
  const [display, setDisplay] = useState(() => (0).toFixed(decimals));

  const cb = useRef({ onTick, onDone, value });
  const doneRef = useRef(false);
  useEffect(() => {
    cb.current = { onTick, onDone, value };
  });

  useEffect(() => {
    const unsubscribe = rendered.on('change', (text) => {
      setDisplay(text);
      const { onTick: tick, onDone: done, value: target } = cb.current;
      const n = parseFloat(text);
      if (target > 0) tick?.(Math.min(1, n / target));
      if (!doneRef.current && text === target.toFixed(decimals)) {
        doneRef.current = true;
        done?.();
      }
    });
    return unsubscribe;
  }, [rendered, decimals]);

  useEffect(() => {
    source.set(value);
  }, [source, value]);

  return <span className={cn('tabular-nums', className)}>{display}</span>;
}

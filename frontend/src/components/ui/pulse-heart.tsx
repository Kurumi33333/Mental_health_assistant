import { useEffect, useRef } from 'react';
import { motion, useAnimationControls, useInView } from 'framer-motion';
import { Heart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { FRAMER_MOTION } from '@/lib/motion-config';

/**
 * PulseHeart —— 按心跳节奏一下一下搏动的心（灵感来自 React Bits `PulseHeart`）。
 *
 * `active` 为真时按 `bpm` 搏动（「咚—咚」两下，第二下略弱），并在每一拍回调 `onBeat`。
 * 离屏或 `active` 为假时停止。reduced-motion 下不搏动、不回调。
 *
 * 节拍由 `setInterval` 驱动而不是 framer 的 `repeat`：这样画面和 `onBeat`（音效）
 * 共用同一个时钟，不会漂移。
 */
interface PulseHeartProps {
  active: boolean;
  bpm?: number;
  className?: string;
  iconClassName?: string;
  onBeat?: () => void;
}

export function PulseHeart({ active, bpm = 64, className, iconClassName, onBeat }: PulseHeartProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const controls = useAnimationControls();
  const beatRef = useRef(onBeat);
  useEffect(() => {
    beatRef.current = onBeat;
  });

  useEffect(() => {
    if (!active || !inView || prefersReducedMotion) {
      controls.start({ scale: 1, transition: { duration: FRAMER_MOTION.duration.normal } });
      return;
    }
    const beat = () => {
      controls.start({
        scale: [1, 1.22, 1.02, 1.12, 1],
        transition: { duration: FRAMER_MOTION.duration.slow, times: [0, 0.18, 0.4, 0.58, 1] },
      });
      beatRef.current?.();
    };
    beat();
    const id = window.setInterval(beat, 60000 / bpm);
    return () => window.clearInterval(id);
  }, [active, inView, prefersReducedMotion, bpm, controls]);

  return (
    <div ref={ref} className={cn('inline-flex', className)} aria-hidden>
      <motion.div animate={controls}>
        <Heart className={cn('h-12 w-12', iconClassName)} strokeWidth={1.5} fill="currentColor" />
      </motion.div>
    </div>
  );
}

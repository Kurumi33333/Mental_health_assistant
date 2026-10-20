import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { gsap, useGSAP } from '@/lib/landing-scroll';
import { landingAudio } from '@/lib/landing-audio';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

/**
 * 呼吸球 —— Hero 右侧情绪卡片背后一团随呼吸起伏的光。
 *
 * ## 为什么做它
 * 心理健康产品的第一屏，最该传达的不是功能，而是「慢下来」。一团 4 秒吸 / 6 秒呼
 * 的光就是最直接的引导（呼气比吸气长，是放松型呼吸的标准节奏）。
 * 球的颜色会跟着用户选的心情走（`tint`），选心情 = 球被「染」上那种情绪的颜色。
 *
 * ## 约束
 * - 一条 GSAP 时间轴无限循环，**离屏即暂停**（IntersectionObserver），不空转。
 * - reduced-motion：球保持静止，不显示吸/呼气文字，也不驱动铺底音。
 * - 音频的铺底起伏挂在时间轴的「吸气 / 呼气」两个节点上，画面与声音严格同拍。
 * - 颜色只通过 `tint` 传入（调用方给色板色值），这里不写死。
 */
export const BREATH_SEC = { in: 4, out: 6 } as const;

interface BreathingOrbProps {
  tint: string;
  /** 是否显示「吸气 / 呼气」文字 */
  showLabel?: boolean;
  className?: string;
}

export function BreathingOrb({ tint, showLabel = true, className }: BreathingOrbProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [phase, setPhase] = useState<'in' | 'out'>('in');

  useGSAP(
    () => {
      const body = bodyRef.current;
      const ring = ringRef.current;
      if (!body || !ring) return;
      gsap.set(body, { scale: 0.8 });
      gsap.set(ring, { scale: 0.8, opacity: 0.5 });
      if (prefersReducedMotion) return;

      const tl = gsap.timeline({ repeat: -1, paused: true });
      tl.call(() => {
        setPhase('in');
        landingAudio.breathe(1, BREATH_SEC.in);
      })
        .to(body, { scale: 1.14, duration: BREATH_SEC.in, ease: 'sine.inOut' }, 0)
        .to(ring, { scale: 1.3, opacity: 0.18, duration: BREATH_SEC.in, ease: 'sine.inOut' }, 0)
        .call(() => {
          setPhase('out');
          landingAudio.breathe(0.15, BREATH_SEC.out);
        })
        .to(body, { scale: 0.8, duration: BREATH_SEC.out, ease: 'sine.inOut' })
        .to(ring, { scale: 0.8, opacity: 0.5, duration: BREATH_SEC.out, ease: 'sine.inOut' }, '<');
      tlRef.current = tl;
    },
    { scope: rootRef, dependencies: [prefersReducedMotion], revertOnUpdate: true },
  );

  // 离屏暂停 / 回屏继续；暂停时把铺底音一并淡出
  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion) return;
    const io = new IntersectionObserver(([entry]) => {
      const tl = tlRef.current;
      if (!tl) return;
      if (entry.isIntersecting) {
        tl.play();
      } else {
        tl.pause();
        landingAudio.breathe(0, 1.2);
      }
    });
    io.observe(root);
    return () => {
      io.disconnect();
      tlRef.current?.pause();
      landingAudio.breathe(0, 0.6);
    };
  }, [prefersReducedMotion]);

  // 心情变了：球被「染」成新的颜色
  useGSAP(
    () => {
      const color = tint;
      gsap.to(glowRef.current, { backgroundColor: color, duration: 1.2, ease: 'power2.out' });
      gsap.to(ringRef.current, { borderColor: color, duration: 1.2, ease: 'power2.out' });
    },
    { dependencies: [tint], scope: rootRef },
  );

  return (
    <div
      ref={rootRef}
      aria-hidden
      className={`pointer-events-none absolute inset-0 flex items-center justify-center ${className ?? ''}`}
    >
      <div ref={ringRef} className="absolute h-[86%] aspect-square rounded-full border" />
      <div ref={bodyRef} className="absolute h-[86%] aspect-square">
        <div
          ref={glowRef}
          className="h-full w-full rounded-full opacity-[0.5] blur-[48px]"
          style={{ backgroundColor: tint }}
        />
      </div>
      {showLabel && !prefersReducedMotion ? (
        <motion.span
          key={phase}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="absolute top-3 left-1/2 -translate-x-1/2 text-token-meta tracking-[0.3em] text-[color:var(--text-tertiary)]"
        >
          {phase === 'in' ? '吸气' : '呼气'}
        </motion.span>
      ) : null}
    </div>
  );
}

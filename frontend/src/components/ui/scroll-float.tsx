import { useRef, type ElementType } from 'react';
import { gsap, SplitText, useGSAP } from '@/lib/landing-scroll';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

/**
 * ScrollFloat —— 逐字「浮起」揭示（改编自 React Bits `ScrollFloat`，GSAP + SplitText）。
 *
 * 每个字从下方拉长压扁的状态弹起落位，进入视口时**播一次**（原版是 scrub；这里改成
 * 一次性播放，是为了让 `onChar` 的音效与每个字的落位严格同拍 —— scrub 轴上没有「第几个字落下了」的事件）。
 *
 * - 容器可换（`as`），默认 `span`；字号 / 字体由调用方的类名决定，组件内部不写。
 * - reduced-motion：直接显示终态，不拆字。
 * - `onChar(i)`：第 i 个字开始浮起时回调（调用方接音效）。
 */
interface ScrollFloatProps {
  children: string;
  as?: ElementType;
  className?: string;
  /** 逐字间隔（秒） */
  stagger?: number;
  /** 触发位置，ScrollTrigger 的 start 写法 */
  start?: string;
  onChar?: (index: number) => void;
  onDone?: () => void;
}

export function ScrollFloat({
  children,
  as: Tag = 'span',
  className,
  stagger = 0.045,
  start = 'top 88%',
  onChar,
  onDone,
}: ScrollFloatProps) {
  const ref = useRef<HTMLElement>(null);
  const { prefersReducedMotion } = useMotionPreferences();

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || prefersReducedMotion) return;
      const split = new SplitText(el, { type: 'chars', charsClass: 'scroll-float__char', mask: 'chars' });
      const chars = split.chars as HTMLElement[];
      gsap.set(chars, { yPercent: 120, scaleY: 2.2, scaleX: 0.7, transformOrigin: '50% 0%', opacity: 0 });
      const tl = gsap.timeline({
        // 可逆：滚回触发点上方时整段倒放，再次滚入重新播放
        scrollTrigger: { trigger: el, start, toggleActions: 'play none none reverse' },
        onComplete: () => onDone?.(),
      });
      tl.to(chars, {
        yPercent: 0,
        scaleY: 1,
        scaleX: 1,
        opacity: 1,
        duration: 0.9,
        ease: 'back.out(1.6)',
        stagger,
      });
      if (onChar) chars.forEach((_, i) => tl.call(() => !tl.reversed() && onChar(i), [], i * stagger));
      return () => split.revert();
    },
    { scope: ref, dependencies: [children, prefersReducedMotion], revertOnUpdate: true },
  );

  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}

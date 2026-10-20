import { useEffect, useId, useRef } from 'react';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

/**
 * SloshGauge —— 会晃荡的液体量表（灵感来自 React Bits `SloshGauge`）。
 *
 * 一只玻璃罐，液面随 `value`（0..1）升降；**数值变化的速度**被注入成波浪振幅，
 * 拖得越快晃得越凶，之后按阻尼衰减回平。可拖拽，也可用 ↑↓ 键调节（`role="slider"`）。
 * 液面用 SVG path 逐帧重算（rAF 直接写 `d`），离屏暂停；reduced-motion 下液面静止。
 *
 * - 液体颜色走 CSS `color`（`currentColor`），调用方用类名控制。
 * - `onSlosh(level)` 拖动中每变化 ≥ 0.05 回调一次（调用方接「咕嘟」音效）。
 */
interface SloshGaugeProps {
  value: number;
  onChange: (value: number) => void;
  label: string;
  className?: string;
  onSlosh?: (level: number) => void;
}

const W = 120;
const H = 180;

export function SloshGauge({ value, onChange, label, className, onSlosh }: SloshGaugeProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const clipId = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const backRef = useRef<SVGPathElement>(null);
  const state = useRef({ level: value, target: value, amp: 0, phase: 0, visible: true, lastSlosh: value });
  const raf = useRef(0);
  const cb = useRef({ onSlosh, onChange });
  useEffect(() => {
    cb.current = { onSlosh, onChange };
  });

  // value → 目标液位；变化量转成振幅
  useEffect(() => {
    const s = state.current;
    s.amp = Math.min(9, s.amp + Math.abs(value - s.target) * 40);
    s.target = value;
  }, [value]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const s = state.current;
    const draw = () => {
      const y0 = H * (1 - s.level);
      const wave = (x: number, k: number, p: number, a: number) => y0 + Math.sin(x * k + p) * a;
      let d1 = `M0 ${H} L0 ${wave(0, 0.07, s.phase, s.amp).toFixed(2)}`;
      let d2 = `M0 ${H} L0 ${wave(0, 0.05, -s.phase * 0.8, s.amp * 0.7).toFixed(2)}`;
      for (let x = 4; x <= W; x += 4) {
        d1 += ` L${x} ${wave(x, 0.07, s.phase, s.amp).toFixed(2)}`;
        d2 += ` L${x} ${wave(x, 0.05, -s.phase * 0.8, s.amp * 0.7).toFixed(2)}`;
      }
      pathRef.current?.setAttribute('d', `${d1} L${W} ${H} Z`);
      backRef.current?.setAttribute('d', `${d2} L${W} ${H} Z`);
    };
    if (prefersReducedMotion) {
      s.level = s.target;
      s.amp = 0;
      draw();
      return;
    }
    const loop = () => {
      if (s.visible) {
        s.level += (s.target - s.level) * 0.14;
        s.phase += 0.09 + s.amp * 0.01;
        s.amp = Math.max(1.4, s.amp * 0.965);
        draw();
      }
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    const io = new IntersectionObserver(([e]) => {
      s.visible = e.isIntersecting;
    });
    io.observe(svg);
    return () => {
      cancelAnimationFrame(raf.current);
      io.disconnect();
    };
  }, [prefersReducedMotion]);

  const fromPointer = (clientY: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    const v = Math.min(1, Math.max(0, 1 - (clientY - r.top) / r.height));
    const s = state.current;
    if (Math.abs(v - s.lastSlosh) >= 0.05) {
      s.lastSlosh = v;
      cb.current.onSlosh?.(v);
    }
    cb.current.onChange(v);
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      className={`touch-none cursor-ns-resize select-none outline-none focus:outline-none [-webkit-tap-highlight-color:transparent] ${className ?? ''}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        fromPointer(e.clientY);
      }}
      onPointerMove={(e) => {
        if (e.buttons) fromPointer(e.clientY);
      }}
      onKeyDown={(e) => {
        const step =
          e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 0.1 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -0.1 : 0;
        if (!step) return;
        e.preventDefault();
        const v = Math.min(1, Math.max(0, value + step));
        cb.current.onSlosh?.(v);
        cb.current.onChange(v);
      }}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="2" y="2" width={W - 4} height={H - 4} rx="30" />
        </clipPath>
      </defs>
      <rect x="2" y="2" width={W - 4} height={H - 4} rx="30" fill="currentColor" opacity="0.07" />
      <g clipPath={`url(#${clipId})`} fill="currentColor">
        <path ref={backRef} opacity="0.38" />
        <path ref={pathRef} opacity="0.85" />
      </g>
      <rect x="2" y="2" width={W - 4} height={H - 4} rx="30" fill="none" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
      <path d="M22 26 Q18 60 24 92" fill="none" stroke="white" strokeOpacity="0.5" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

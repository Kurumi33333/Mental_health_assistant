import { useEffect, useRef } from 'react';

/**
 * LetterGlitch —— 满屏字母随机跳色的矩阵背景（改编自 React Bits `LetterGlitch`）。
 *
 * canvas 画一张字母网格，每个周期随机挑一小撮字母换字、换色，颜色在两帧之间平滑插值。
 * 用作深色段的氛围底纹：整体应被压得很暗（调用方用 `opacity` + 遮罩）。
 * 离屏暂停；reduced-motion 下只画一帧静态。
 *
 * - 色板由调用方传入（`colors`）；字符集 `characters`。
 */
interface LetterGlitchProps {
  colors: string[];
  characters?: string;
  /** 每次刷新的间隔（毫秒） */
  speedMs?: number;
  className?: string;
}

const hexToRgb = (hex: string) => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) } : { r: 255, g: 255, b: 255 };
};

interface Cell {
  char: string;
  from: { r: number; g: number; b: number };
  to: { r: number; g: number; b: number };
  t: number;
}

const FONT = 15;
const CW = 10;
const CH = 18;

export function LetterGlitch({
  colors,
  characters = '心屿ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$&*()-_+=/[]{};:<>.,',
  speedMs = 70,
  className,
}: LetterGlitchProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colorKey = colors.join(',');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const g = canvas.getContext('2d');
    if (!g) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const palette = colorKey.split(',').map(hexToRgb);
    const letters = Array.from(characters);
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    let cells: Cell[] = [];
    let cols = 1;
    let raf = 0;
    let last = 0;
    let visible = true;

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      // 背景纹理（22% 透明度）不需要高清：固定 1x，像素量和 fillText 开销都减半以上
      const dpr = 1;
      canvas.width = Math.max(1, rect.width * dpr);
      canvas.height = Math.max(1, rect.height * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.max(1, Math.ceil(rect.width / CW));
      const rows = Math.max(1, Math.ceil(rect.height / CH));
      cells = Array.from({ length: cols * rows }, () => {
        const c = pick(palette);
        return { char: pick(letters), from: c, to: c, t: 1 };
      });
    };

    const draw = () => {
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.font = `${FONT}px monospace`;
      g.textBaseline = 'top';
      cells.forEach((cell, i) => {
        const k = cell.t;
        const r = Math.round(cell.from.r + (cell.to.r - cell.from.r) * k);
        const gr = Math.round(cell.from.g + (cell.to.g - cell.from.g) * k);
        const b = Math.round(cell.from.b + (cell.to.b - cell.from.b) * k);
        g.fillStyle = `rgb(${r},${gr},${b})`;
        g.fillText(cell.char, (i % cols) * CW, Math.floor(i / cols) * CH);
      });
    };

    let lastDraw = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      let changed = false;
      if (now - last > speedMs) {
        last = now;
        const n = Math.max(1, Math.floor(cells.length * 0.04));
        for (let k = 0; k < n; k++) {
          const cell = cells[Math.floor(Math.random() * cells.length)];
          cell.char = pick(letters);
          cell.from = cell.to;
          cell.to = pick(palette);
          cell.t = 0;
        }
        changed = true;
      }
      // 重绘节流到约 20fps，且只在有格子在过渡时才画（原先每帧整屏 fillText，是滚到深色页卡顿的主因）
      if (now - lastDraw < 50) return;
      lastDraw = now;
      cells.forEach((c) => {
        if (c.t < 1) {
          c.t = Math.min(1, c.t + 0.2);
          changed = true;
        }
      });
      if (changed) draw();
    };

    build();
    draw();
    const ro = new ResizeObserver(() => {
      build();
      draw();
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(canvas);
    if (!reduced) raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [colorKey, characters, speedMs]);

  return <canvas ref={canvasRef} aria-hidden className={`block h-full w-full ${className ?? ''}`} />;
}

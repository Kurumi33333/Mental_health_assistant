import { useEffect, useRef, type ReactNode } from 'react';
import './drift-wall.css';

/**
 * DriftWall —— 多行内容各自以不同速度、相反方向缓缓漂移的「墙」（灵感来自 React Bits `DriftWall`）。
 *
 * 每行内容复制一份首尾相接，用 CSS `translateX(-50%)` 无缝循环（合成器线程，不占主线程）。
 * 悬停整面墙或墙滚出视口时暂停；reduced-motion 下完全静止。
 *
 * - 卡片外观由 `renderItem` 决定，组件只负责排布与运动。
 * - 行的速度 / 方向交替：偶数行向左、奇数行向右，时长按 `baseSeconds` 错开。
 */
interface DriftWallProps<T> {
  rows: T[][];
  renderItem: (item: T, row: number, index: number) => ReactNode;
  /** 最快一行走完一个周期的秒数 */
  baseSeconds?: number;
  className?: string;
}

export function DriftWall<T>({ rows, renderItem, baseSeconds = 55, className }: DriftWallProps<T>) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.classList.toggle('is-paused', !e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`drift-wall flex flex-col gap-4 overflow-hidden ${className ?? ''}`}>
      {rows.map((row, r) => (
        <div
          key={r}
          className="drift-wall__row"
          style={{
            ['--drift-dur' as string]: `${baseSeconds + r * 14}s`,
            ['--drift-dir' as string]: r % 2 === 0 ? 'normal' : 'reverse',
          }}
        >
          {[0, 1].map((copy) =>
            row.map((item, i) => (
              <div key={`${copy}-${i}`} aria-hidden={copy === 1}>
                {renderItem(item, r, i)}
              </div>
            )),
          )}
        </div>
      ))}
    </div>
  );
}

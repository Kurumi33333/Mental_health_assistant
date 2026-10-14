import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';

import { cn } from '@/lib/utils';

import './magic-bento.css';

/**
 * MagicBento —— React Bits `MagicBento` 的**外壳**移植（2026-10-13）。
 *
 * 保留的是它真正的价值：**整块网格共享一束指针光**。指针落在任意一张卡上时，
 * 光同时照亮邻卡的边缘（`--mb-near` 在卡片外也继续衰减计算）——这是「一排卡片
 * 像一个整体」的观感来源，也是普通 `:hover` 做不出来的东西。
 *
 * 剥掉的是上游的「内容」部分，理由见 `magic-bento.css` 顶部注释：
 * 内置 6 套视觉、`@hugeicons` 依赖、星星粒子 canvas、replay 回放机制全部移除；
 * `visual` 现在只接受 ReactNode，由调用方提供。
 *
 * 交互引擎（一帧 rAF，按需自停）：
 *   · 聚光     —— 指针位置经指数平滑写入每张卡的 `--mb-x/--mb-y`，`--mb-hot` 控制强度
 *   · 边缘辉光 —— 指针与卡片的**距离**（卡外也参与）→ `--mb-near`
 *   · 点击涟漪 —— 从点击点扩散的一圈描边高光 → `--mb-wx/wy/wr/wa`
 *   · 倾斜     —— 位置驱动的弹簧（`170 * (target - value) - 20 * velocity`）
 *   · 入场     —— IntersectionObserver 触发，按 DOM 顺序错落抬升
 * ⚠️ **rAF 不是常驻循环**：每帧重算 `busy`，所有量都收敛后就停。别把它改成无限循环。
 */

export interface MagicBentoItem {
  id?: string | number;
  title?: ReactNode;
  description?: ReactNode;
  /** 标题上方的细眉标（可选）。 */
  label?: ReactNode;
  icon?: ReactNode;
  /** 卡片上半部分的视觉内容。由调用方提供（本项目是图表）。 */
  visual?: ReactNode;
  colSpan?: number;
  rowSpan?: number;
  href?: string;
  target?: string;
  rel?: string;
  onClick?: (event: ReactMouseEvent) => void;
}

export interface MagicBentoProps {
  items: readonly MagicBentoItem[];
  /** 桌面列数。窄到这个数放不下时会自动塌成 2 列、再塌成 1 列。 */
  columns?: number;
  /**
   * 单行最小高度。行高用 `minmax(rowHeight, auto)`，内容更高时行会长。
   *
   * 数字按 px 处理；也可以传**任意 CSS 长度字符串**（例如
   * `'clamp(200px, 50dvh - 74px, 320px)'`）让行高随视口收缩 ——
   * 落地页特性段被 `pin` 成一屏高的舞台，内容必须矮于视口，否则底部会被视口切掉。
   */
  rowHeight?: number | string;
  gap?: number;
  /** 圆角。接受任意 CSS 长度，默认走 `--radius-lg`。 */
  radius?: string;
  /** 聚光半径（px）。同时决定边缘辉光的覆盖范围。 */
  spotlightRadius?: number;
  enableSpotlight?: boolean;
  enableBorderGlow?: boolean;
  /** 指针驱动的 3D 倾斜。默认关 —— 和聚光同时开容易显得晃。 */
  enableTilt?: boolean;
  /** 点击/回车时从落点扩散一圈描边高光。 */
  clickEffect?: boolean;
  /** 入场错落动画。 */
  intro?: boolean;
  /** 一次性关掉所有动效（`prefers-reduced-motion` 会自动关，无需手动传）。 */
  disableAnimations?: boolean;
  onItemClick?: (item: MagicBentoItem, index: number) => void;
  className?: string;
  style?: CSSProperties;
}

/**
 * 一列窄于这个宽度就塌列。
 *
 * ⚠️ 300 是**为本页内容调的**，不是通用值：3 列布局下窄卡只有 1 个单位宽，
 * 里面还要塞「环形 + 台账」或「12 根柱」，低于 300 就开始挤。
 * 取 300 时约在 1080px 视口从 3 列塌到 2 列（2 列反而更舒服：满宽 / 半+半 / 满宽）。
 */
const MIN_CELL = 300;
/** 塌列后两列仍放不下就变单列。 */
const MIN_PAIR = 200;
/** 入场错落步长（ms）。 */
const STAGGER = 80;
/** 倾斜幅度（deg）。 */
const TILT = 6;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function MagicBento({
  items,
  columns = 3,
  rowHeight = 300,
  gap = 12,
  radius = 'var(--radius-lg)',
  spotlightRadius = 300,
  enableSpotlight = true,
  enableBorderGlow = true,
  enableTilt = false,
  clickEffect = true,
  intro = true,
  disableAnimations = false,
  onItemClick,
  className,
  style,
}: MagicBentoProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const [cols, setCols] = useState(() => Math.max(1, Math.round(columns)));

  const settings = {
    columns: Math.max(1, Math.round(columns)),
    gap: Math.max(0, gap),
    enableBorderGlow,
    enableSpotlight,
    spotlightRadius: Math.max(40, spotlightRadius),
    enableTilt,
    clickEffect,
    intro,
    disableAnimations,
    onItemClick,
  };
  const settingsRef = useRef(settings);

  // ⚠️ 必须在 effect 里写 ref —— `react-hooks/refs` 禁止在渲染期写 `.current`。
  useEffect(() => {
    settingsRef.current = settings;
  });

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const motion = !settingsRef.current.disableAnimations && !reduced;
    const playIntro = motion && settingsRef.current.intro;
    if (motion) root.dataset.motion = '';
    else delete root.dataset.motion;
    if (playIntro) root.dataset.intro = '';
    else delete root.dataset.intro;

    const pointer = { x: -1e5, y: -1e5, inside: false, down: -1 };
    const light = { x: -1e5, y: -1e5, near: 0, ready: false };
    const states: {
      hot: number;
      rx: number;
      ry: number;
      tx: number;
      ty: number;
      vrx: number;
      vry: number;
      vtx: number;
      vty: number;
      press: number;
      vpress: number;
      active: boolean;
      written: Record<string, string>;
    }[] = [];
    const wave = { x: 0, y: 0, t: -1, duration: 1.1, reach: 800 };
    let rects: (DOMRect | null)[] = [];
    let bounds: DOMRect | null = null;
    let dirty = true;
    let raf = 0;
    let last = 0;
    let visible = true;
    let entered = !playIntro;
    let settleTimer = 0;
    let introTimer = 0;

    const stateFor = (index: number) => {
      if (!states[index]) {
        states[index] = {
          hot: 0,
          rx: 0,
          ry: 0,
          tx: 0,
          ty: 0,
          vrx: 0,
          vry: 0,
          vtx: 0,
          vty: 0,
          press: 1,
          vpress: 0,
          active: false,
          written: {},
        };
      }
      return states[index];
    };

    /** 只在值真的变了才写 CSS 变量 —— 每帧写几十个变量会持续触发样式重算。 */
    const write = (element: HTMLElement, state: { written: Record<string, string> }, name: string, value: string) => {
      if (state.written[name] === value) return;
      state.written[name] = value;
      element.style.setProperty(name, value);
    };

    const measure = () => {
      dirty = false;
      bounds = root.getBoundingClientRect();
      rects = cellRefs.current.map((cell) => (cell ? cell.getBoundingClientRect() : null));
    };

    const startWave = (x: number, y: number, duration: number) => {
      if (!motion || !bounds) return;
      wave.x = x;
      wave.y = y;
      wave.t = 0;
      wave.duration = duration;
      wave.reach =
        Math.max(
          Math.hypot(x - bounds.left, y - bounds.top),
          Math.hypot(x - bounds.right, y - bounds.top),
          Math.hypot(x - bounds.left, y - bounds.bottom),
          Math.hypot(x - bounds.right, y - bounds.bottom)
        ) + 140;
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      if (dirty) measure();
      const s = settingsRef.current;
      const cards = cardRefs.current;
      let busy = false;

      const margin = s.spotlightRadius * 0.5;
      const near =
        pointer.inside &&
        bounds &&
        pointer.x > bounds.left - margin &&
        pointer.x < bounds.right + margin &&
        pointer.y > bounds.top - margin &&
        pointer.y < bounds.bottom + margin
          ? 1
          : 0;
      if (!light.ready && near) {
        light.x = pointer.x;
        light.y = pointer.y;
        light.ready = true;
      }
      const follow = 1 - Math.exp(-dt / 0.05);
      light.x += (pointer.x - light.x) * follow;
      light.y += (pointer.y - light.y) * follow;
      const fade = 1 - Math.exp(-dt / (near > light.near ? 0.12 : 0.4));
      light.near += (near - light.near) * fade;
      if (Math.abs(near - light.near) < 0.002) light.near = near;
      else busy = true;
      if (Math.abs(pointer.x - light.x) + Math.abs(pointer.y - light.y) > 0.3) busy = true;

      let waveRadius = 0;
      let waveAlpha = 0;
      if (wave.t >= 0) {
        wave.t += dt;
        const progress = Math.min(1, wave.t / wave.duration);
        waveRadius = wave.reach * (1 - Math.pow(1 - progress, 2.2));
        waveAlpha = Math.pow(1 - progress, 1.3);
        if (progress >= 1) {
          wave.t = -1;
          waveAlpha = 0;
        } else busy = true;
      }

      cards.forEach((card, index) => {
        const rect = rects[index];
        if (!card || !rect) return;
        const state = stateFor(index);
        const lx = light.x - rect.left;
        const ly = light.y - rect.top;
        const px = pointer.x - rect.left;
        const py = pointer.y - rect.top;
        const inside = pointer.inside && entered && px >= 0 && py >= 0 && px <= rect.width && py <= rect.height;

        if (inside !== state.active) {
          state.active = inside;
          if (inside) card.dataset.active = '';
          else delete card.dataset.active;
        }

        const hotTarget = inside && s.enableSpotlight ? 1 : 0;
        state.hot += (hotTarget - state.hot) * (1 - Math.exp(-dt / (hotTarget > state.hot ? 0.14 : 0.32)));
        if (Math.abs(hotTarget - state.hot) < 0.002) state.hot = hotTarget;
        else busy = true;

        const u = clamp(px / Math.max(1, rect.width), 0, 1) - 0.5;
        const v = clamp(py / Math.max(1, rect.height), 0, 1) - 0.5;
        const tilt = inside && s.enableTilt && motion;
        const targets = [tilt ? -v * 2 * TILT : 0, tilt ? u * 2 * TILT : 0];
        const keys: [string, string][] = [
          ['rx', 'vrx'],
          ['ry', 'vry'],
        ];
        const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
        const h = dt / steps;
        keys.forEach(([key, velocity], k) => {
          for (let step = 0; step < steps; step++) {
            state[velocity as 'vrx' | 'vry'] +=
              (170 * (targets[k] - state[key as 'rx' | 'ry']) - 20 * state[velocity as 'vrx' | 'vry']) * h;
            state[key as 'rx' | 'ry'] += state[velocity as 'vrx' | 'vry'] * h;
          }
          if (
            Math.abs(targets[k] - state[key as 'rx' | 'ry']) < 0.002 &&
            Math.abs(state[velocity as 'vrx' | 'vry']) < 0.01
          ) {
            state[key as 'rx' | 'ry'] = targets[k];
            state[velocity as 'vrx' | 'vry'] = 0;
          } else busy = true;
        });

        const pressTarget = pointer.down === index && s.clickEffect && motion ? 0.985 : 1;
        for (let step = 0; step < steps; step++) {
          state.vpress += (420 * (pressTarget - state.press) - 28 * state.vpress) * h;
          state.press += state.vpress * h;
        }
        if (Math.abs(pressTarget - state.press) < 0.0002 && Math.abs(state.vpress) < 0.001) {
          state.press = pressTarget;
          state.vpress = 0;
        } else busy = true;

        write(card, state, '--mb-x', `${lx.toFixed(1)}px`);
        write(card, state, '--mb-y', `${ly.toFixed(1)}px`);
        write(card, state, '--mb-near', (s.enableBorderGlow ? light.near : 0).toFixed(3));
        write(card, state, '--mb-hot', state.hot.toFixed(3));
        write(card, state, '--mb-rx', `${state.rx.toFixed(3)}deg`);
        write(card, state, '--mb-ry', `${state.ry.toFixed(3)}deg`);
        write(card, state, '--mb-press', state.press.toFixed(4));
        write(card, state, '--mb-wx', `${(wave.x - rect.left).toFixed(1)}px`);
        write(card, state, '--mb-wy', `${(wave.y - rect.top).toFixed(1)}px`);
        write(card, state, '--mb-wr', `${waveRadius.toFixed(1)}px`);
        write(card, state, '--mb-wa', waveAlpha.toFixed(3));
      });

      if (busy && visible) raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (raf || !visible) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const cardIndex = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return -1;
      const card = target.closest('.magic-bento__card');
      return card instanceof HTMLElement ? cardRefs.current.indexOf(card) : -1;
    };

    const onPointerMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.inside = true;
      wake();
    };

    const onPointerOut = (event: PointerEvent) => {
      if (event.relatedTarget) return;
      pointer.inside = false;
      pointer.down = -1;
      wake();
    };

    const onPointerDown = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.inside = true;
      pointer.down = cardIndex(event.target);
      wake();
    };

    const release = () => {
      if (pointer.down < 0) return;
      pointer.down = -1;
      wake();
    };

    const activate = (index: number, x: number, y: number) => {
      const card = cardRefs.current[index];
      if (!card) return;
      if (settingsRef.current.clickEffect) {
        if (dirty) measure();
        startWave(x, y, 1.1);
      }
      wake();
    };

    const onClick = (event: MouseEvent) => {
      const index = cardIndex(event.target);
      const card = cardRefs.current[index];
      if (!card) return;
      if (event.detail === 0) {
        const rect = card.getBoundingClientRect();
        activate(index, rect.left + rect.width / 2, rect.top + rect.height / 2);
      } else activate(index, event.clientX, event.clientY);
    };

    /** 键盘激活：卡片本体是 role="button"，Enter/Space 等价于点击卡片中心。 */
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const card = cardRefs.current[cardIndex(event.target)];
      if (!card || event.target !== card || card.tagName === 'A') return;
      event.preventDefault();
      card.click();
    };

    const onScroll = () => {
      dirty = true;
      wake();
    };

    const resizeObserver = new ResizeObserver(() => {
      const s = settingsRef.current;
      const width = root.clientWidth;
      const cell = (count: number) => (width - s.gap * (count - 1)) / count;
      const next = cell(s.columns) >= MIN_CELL ? s.columns : s.columns >= 2 && cell(2) >= MIN_PAIR ? 2 : 1;
      setCols(next);
      dirty = true;
      wake();
    });
    resizeObserver.observe(root);

    const enter = () => {
      entered = true;
      let order = 0;
      cellRefs.current.forEach((cell) => {
        if (!cell) return;
        cell.style.setProperty('--mb-delay', `${order++ * STAGGER}ms`);
        cell.dataset.state = 'in';
      });
      if (dirty) measure();
      introTimer = window.setTimeout(() => {
        if (bounds) startWave(bounds.left, bounds.top, 1.7);
        wake();
      }, 260);
      settleTimer = window.setTimeout(() => {
        cellRefs.current.forEach((cell) => cell?.style.setProperty('--mb-delay', '0ms'));
      }, order * STAGGER + 2600);
      wake();
    };

    let gate: IntersectionObserver | null = null;
    if (playIntro && typeof IntersectionObserver !== 'undefined') {
      gate = new IntersectionObserver(
        (entries, observer) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          observer.disconnect();
          enter();
        },
        { threshold: 0.15 }
      );
      gate.observe(root);
    } else {
      cellRefs.current.forEach((cell) => {
        if (!cell) return;
        cell.style.setProperty('--mb-delay', '0ms');
        cell.dataset.state = 'in';
      });
    }

    const visibility = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) {
        dirty = true;
        wake();
      }
    });
    visibility.observe(root);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', release, { passive: true });
    window.addEventListener('pointercancel', release, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('resize', onScroll, { passive: true });
    document.addEventListener('pointerout', onPointerOut);
    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(settleTimer);
      window.clearTimeout(introTimer);
      gate?.disconnect();
      visibility.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('pointerout', onPointerOut);
      root.removeEventListener('click', onClick);
      root.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  /** 列数变化后，已挂载的格子若还没进过场，补一次（例如从 3 列塌到 2 列时新露出的格子）。 */
  useLayoutEffect(() => {
    cellRefs.current.length = items.length;
    cardRefs.current.length = items.length;
    cellRefs.current.forEach((cell) => {
      if (cell && cell.dataset.state !== 'in') cell.dataset.state = 'in';
    });
  }, [items, cols]);

  const setCellRef = useCallback((index: number, element: HTMLDivElement | null) => {
    cellRefs.current[index] = element;
  }, []);
  const setCardRef = useCallback((index: number, element: HTMLElement | null) => {
    cardRefs.current[index] = element;
  }, []);

  const span = Math.max(1, cols);

  return (
    <div
      ref={rootRef}
      className={cn('magic-bento', className)}
      data-motion={disableAnimations ? undefined : ''}
      data-intro={intro && !disableAnimations ? '' : undefined}
      style={{
        '--mb-radius': radius,
        '--mb-spot-size': `${Math.max(40, spotlightRadius)}px`,
        '--mb-border-size': `${Math.round(Math.max(40, spotlightRadius) * 0.75)}px`,
        gridTemplateColumns: `repeat(${span}, minmax(0, 1fr))`,
        // 数字 → px；字符串原样用（允许 `clamp()` 之类的响应式轨道高度）。
        gridAutoRows: `minmax(${typeof rowHeight === 'number' ? `${Math.max(1, rowHeight)}px` : rowHeight}, auto)`,
        gap: `${Math.max(0, gap)}px`,
        ...style,
      } as CSSProperties}
    >
      {items.map((item, index) => {
        const clickable = Boolean(item.href || item.onClick || onItemClick);
        const handleClick = (event: ReactMouseEvent) => {
          item.onClick?.(event);
          onItemClick?.(item, index);
        };
        const cardProps = {
          className: 'magic-bento__card',
          'data-clickable': clickable ? '' : undefined,
          onClick: clickable ? handleClick : undefined,
        };

        const body = (
          <>
            {enableSpotlight && <span className="magic-bento__light" />}
            <div className="magic-bento__content">
              {(item.icon || item.label) && (
                <div className="magic-bento__header">
                  {item.icon && <span className="magic-bento__icon">{item.icon}</span>}
                  {item.label && <span className="magic-bento__label">{item.label}</span>}
                </div>
              )}
              {item.visual && (
                <div className="magic-bento__visual" aria-hidden="true">
                  {item.visual}
                </div>
              )}
              {(item.title || item.description) && (
                <div className="magic-bento__text">
                  {item.title && <h3 className="magic-bento__title">{item.title}</h3>}
                  {item.description && <p className="magic-bento__description">{item.description}</p>}
                </div>
              )}
            </div>
            <span className="magic-bento__rim" />
            <span className="magic-bento__border" />
          </>
        );

        return (
          <div
            key={item.id ?? index}
            ref={(element) => setCellRef(index, element)}
            className="magic-bento__cell"
            style={{
              gridColumn: `span ${Math.min(span, Math.max(1, Math.round(item.colSpan ?? 1)))}`,
              gridRow: `span ${Math.max(1, Math.round(item.rowSpan ?? 1))}`,
            }}
          >
            {item.href ? (
              <a {...cardProps} ref={(element) => setCardRef(index, element)} href={item.href} target={item.target} rel={item.rel}>
                {body}
              </a>
            ) : (
              <div
                {...cardProps}
                ref={(element) => setCardRef(index, element)}
                role={clickable ? 'button' : undefined}
                tabIndex={clickable ? 0 : undefined}
                aria-label={clickable ? (typeof item.title === 'string' ? item.title : undefined) : undefined}
              >
                {body}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default MagicBento;

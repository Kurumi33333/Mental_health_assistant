import { useEffect, useRef, type CSSProperties } from 'react';

import './bounce-cards.css';

/**
 * BounceCards —— 会「散开」的扇形卡片组（改编自 React Bits 的 `BounceCards`）。
 *
 * 卡片以弹簧物理从中心「弹」入场，悬停时被指的那张站直并放大、其余向两侧让开。
 * 全部运动在 `requestAnimationFrame` 里以**速度积分**推进（不是 CSS transition），
 * 所以松手/移开时是自然的过冲与回弹。
 *
 * ## 相对原版的刻意改动（改前先读）
 *
 * 1. **配色走项目 token**：边框默认 `--palette-neutral-white`（暖纸底上的白色卡边），
 *    焦点环走 `--text-brand`，过渡时长走 `--duration-normal` / `--ease-out`。
 *    原版写死的 `#ffffff` 与 `0.3s ease` 已移除。
 * 2. **圆角默认对齐 token**：`radius` 默认 16（= `--radius-lg`），不再自造一套。
 * 3. **reduced-motion 在 JS 里降级**：`prefers-reduced-motion: reduce` 时卡片不做
 *    弹入与位移，直接落到最终位置（不是「动画变快」）。
 * 4. **CSS 与组件分离**：样式抽到 `bounce-cards.css`，用 CSS 变量注入尺寸，
 *    避免把几何参数写进内联 style 的字符串拼接里。
 */

const PATTERN = [1, 0.5, -0.3, -1, 0.2, 0.75, -0.6, 0.35, -0.85, 0.1];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

interface Slot {
  x: number;
  y: number;
  rotate: number;
}

const parseTransform = (value: string | undefined): Slot | null => {
  if (typeof value !== 'string') return null;
  const rotate = value.match(/rotate\(\s*(-?[\d.]+)deg\s*\)/);
  const translate = value.match(/translate\(\s*(-?[\d.]+)px(?:\s*,\s*(-?[\d.]+)px)?\s*\)/);
  return {
    x: translate ? Number(translate[1]) : 0,
    y: translate && translate[2] ? Number(translate[2]) : 0,
    rotate: rotate ? Number(rotate[1]) : 0,
  };
};

export interface BounceCardImage {
  src: string;
  alt?: string;
}

/**
 * emoji 卡：用表情符号代替图片。
 *
 * 为什么需要这一支：情绪本身就是符号化的 —— 「此刻心情」这类语义用 emoji 比照片更贴题，
 * 一眼可辨，也不依赖图片素材的相关性（照片表达的是「氛围」，emoji 表达的是「是哪一种情绪」）。
 *
 * `label` 一个字段担两个职责：
 *   ① 卡内小字（让符号有明确所指，不然 5 个 emoji 猜不出区别）；
 *   ② 无障碍名称（经 `role="img"` 的 `aria-label` 暴露给屏幕阅读器）。
 */
export interface BounceCardEmoji {
  emoji: string;
  label?: string;
}

export type BounceCardItem = string | BounceCardImage | BounceCardEmoji;

/** 归一化后的卡。`emoji` 非空即为 emoji 卡，否则是图片卡。 */
interface ResolvedCard {
  src: string;
  emoji: string;
  /** 无障碍名称 */
  alt: string;
  /** 卡内小字（仅 emoji 卡用） */
  label: string;
}

const toCard = (item: BounceCardItem): ResolvedCard => {
  if (typeof item === 'string') return { src: item, emoji: '', alt: '', label: '' };
  if ('emoji' in item && item.emoji) {
    return { src: '', emoji: item.emoji, alt: item.label ?? '', label: item.label ?? '' };
  }
  const image = item as BounceCardImage;
  return { src: image.src ?? '', emoji: '', alt: image.alt ?? '', label: '' };
};

export interface BounceCardsProps {
  images?: BounceCardItem[];
  className?: string;
  style?: CSSProperties;
  containerWidth?: number;
  containerHeight?: number;
  cardSize?: number;
  spread?: number;
  rotation?: number;
  arc?: number;
  animationDelay?: number;
  animationStagger?: number;
  bounciness?: number;
  enableHover?: boolean;
  pushDistance?: number;
  hoverScale?: number;
  borderWidth?: number;
  borderColor?: string;
  radius?: number;
  shadow?: boolean;
  transformStyles?: string[];
  onCardClick?: (index: number) => void;
}

interface Body {
  x: number;
  y: number;
  rotate: number;
  scale: number;
  vx: number;
  vy: number;
  vr: number;
  vs: number;
  born: number;
}

export function BounceCards({
  images = [],
  className = '',
  style,
  containerWidth = 400,
  containerHeight = 400,
  cardSize = 200,
  spread = 85,
  rotation = 10,
  arc = 0,
  animationDelay = 0.5,
  animationStagger = 0.06,
  bounciness = 0.6,
  enableHover = true,
  pushDistance = 160,
  hoverScale = 1.06,
  borderWidth = 5,
  borderColor = 'var(--palette-neutral-white)',
  radius = 16,
  shadow = true,
  transformStyles,
  onCardClick,
}: BounceCardsProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const wakeRef = useRef<(() => void) | null>(null);
  const cards = images.map(toCard);
  const count = cards.length;
  const middle = (count - 1) / 2;
  const reach = Math.max(1, middle);
  const slots: Slot[] = cards.map((_, i) => {
    const custom = transformStyles ? parseTransform(transformStyles[i]) : null;
    if (custom) return custom;
    const offset = i - middle;
    return {
      x: offset * spread,
      y: arc * (offset / reach) ** 2,
      rotate: rotation * PATTERN[i % PATTERN.length],
    };
  });
  const settings = {
    slots,
    cardSize: Math.max(10, cardSize),
    delay: Math.max(0, animationDelay),
    stagger: Math.max(0, animationStagger),
    bounciness: clamp(bounciness, 0, 1),
    enableHover,
    pushDistance,
    hoverScale: clamp(hoverScale, 0.5, 2),
    clickable: typeof onCardClick === 'function',
  };
  const settingsRef = useRef(settings);
  const clickRef = useRef(onCardClick);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const bodies: Body[] = [];
    const state = { hovered: -1, time: 0, layer: -1 };
    let raf = 0;
    // 首帧时间戳由 `wake()` 在启动时写入（见下方 `wake();`），这里不做渲染期的
    // `performance.now()` 调用 —— 那会被 react-hooks 的纯度检查判为副作用。
    let last = 0;
    let alive = true;

    const body = (i: number): Body => {
      if (!bodies[i]) {
        const slot = settingsRef.current.slots[i] ?? { x: 0, y: 0, rotate: 0 };
        bodies[i] = {
          x: slot.x,
          y: slot.y,
          rotate: slot.rotate,
          scale: reduce ? 1 : 0,
          vx: 0,
          vy: 0,
          vr: 0,
          vs: 0,
          born: state.time,
        };
      }
      return bodies[i];
    };

    const step = (value: number, velocity: number, target: number, stiffness: number, damping: number, dt: number) => {
      const next = velocity + ((target - value) * stiffness - velocity * damping) * dt;
      return [value + next * dt, next] as const;
    };

    const frame = (now: number) => {
      raf = 0;
      if (!alive) return;
      const s = settingsRef.current;
      const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
      last = now;
      state.time += dt;

      const hovered = s.enableHover ? state.hovered : -1;
      const popStiffness = 170;
      const popDamping = 2 * (1 - 0.85 * s.bounciness) * Math.sqrt(popStiffness);
      const moveStiffness = 210;
      const moveDamping = 2 * (reduce ? 1 : 0.72) * Math.sqrt(moveStiffness);
      const substeps = Math.ceil(dt / (1 / 240));
      const h = dt / substeps;
      let moving = 0;

      for (let i = 0; i < s.slots.length; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const card = body(i);
        const slot = s.slots[i];
        const appeared = reduce || state.time - card.born >= s.delay + i * s.stagger;
        let targetX = slot.x;
        let targetY = slot.y;
        let targetRotate = slot.rotate;
        let targetScale = appeared ? 1 : 0;
        if (hovered >= 0 && appeared) {
          if (i === hovered) {
            targetY = slot.y - s.cardSize * 0.04;
            targetRotate = 0;
            targetScale = s.hoverScale;
          } else {
            targetX = slot.x + Math.sign(i - hovered) * s.pushDistance;
          }
        }
        for (let k = 0; k < substeps; k++) {
          [card.x, card.vx] = step(card.x, card.vx, targetX, moveStiffness, moveDamping, h);
          [card.y, card.vy] = step(card.y, card.vy, targetY, moveStiffness, moveDamping, h);
          [card.rotate, card.vr] = step(card.rotate, card.vr, targetRotate, moveStiffness, moveDamping, h);
          if (reduce) {
            card.scale = targetScale;
            card.vs = 0;
          } else {
            [card.scale, card.vs] = step(card.scale, card.vs, targetScale, popStiffness, popDamping, h);
          }
        }
        moving +=
          Math.abs(card.vx) +
          Math.abs(card.vy) +
          Math.abs(card.vr) +
          Math.abs(card.vs) * 100 +
          Math.abs(targetX - card.x) +
          Math.abs(targetY - card.y) +
          Math.abs(targetRotate - card.rotate) +
          Math.abs(targetScale - card.scale) * 100 +
          (appeared ? 0 : 1);
        el.style.transform = `translate(-50%, -50%) translate3d(${card.x.toFixed(2)}px, ${card.y.toFixed(
          2,
        )}px, 0) rotate(${card.rotate.toFixed(3)}deg) scale(${Math.max(0, card.scale).toFixed(4)})`;
      }

      if (state.layer !== hovered) {
        state.layer = hovered;
        cardRefs.current.forEach((el, i) => {
          if (!el) return;
          el.style.zIndex = i === hovered ? String(s.slots.length + 1) : String(i + 1);
          el.toggleAttribute('data-active', i === hovered);
        });
      }

      if (moving > 0.02) raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (raf || !alive) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    wakeRef.current = wake;

    const pick = (event: { clientX: number; clientY: number }) => {
      const s = settingsRef.current;
      const rect = root.getBoundingClientRect();
      const px = event.clientX - rect.left - rect.width / 2;
      const py = event.clientY - rect.top - rect.height / 2;
      let best = -1;
      let distance = Infinity;
      s.slots.forEach((slot, i) => {
        const gap = Math.abs(px - slot.x);
        if (gap < distance) {
          distance = gap;
          best = i;
        }
      });
      if (best < 0) return -1;
      const slot = s.slots[best];
      const half = s.cardSize / 2;
      if (Math.abs(py - slot.y) > half + 12 || distance > half + 12) return -1;
      if (state.hovered >= 0 && state.hovered !== best) {
        const current = s.slots[state.hovered];
        if (current && Math.abs(px - current.x) - distance < 6) return state.hovered;
      }
      return best;
    };

    const onMove = (event: PointerEvent) => {
      const next = pick(event);
      if (next !== state.hovered) {
        state.hovered = next;
        wake();
      }
    };
    const onLeave = () => {
      if (state.hovered !== -1) {
        state.hovered = -1;
        wake();
      }
    };
    const onClick = (event: MouseEvent) => {
      const index = pick(event);
      if (index < 0) return;
      const card = bodies[index];
      if (card && !reduce) card.vs -= 2.2;
      wake();
      clickRef.current?.(index);
    };
    const onFocus = (event: FocusEvent) => {
      const index = cardRefs.current.indexOf(event.target as HTMLDivElement);
      if (index >= 0) {
        state.hovered = index;
        wake();
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const index = cardRefs.current.indexOf(event.target as HTMLDivElement);
      if (index < 0 || !settingsRef.current.clickable) return;
      event.preventDefault();
      if (bodies[index] && !reduce) bodies[index].vs -= 2.2;
      wake();
      clickRef.current?.(index);
    };

    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerdown', onMove);
    root.addEventListener('pointerleave', onLeave);
    root.addEventListener('click', onClick);
    root.addEventListener('focusin', onFocus);
    root.addEventListener('focusout', onLeave);
    root.addEventListener('keydown', onKey);
    wake();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      wakeRef.current = null;
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerdown', onMove);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('click', onClick);
      root.removeEventListener('focusin', onFocus);
      root.removeEventListener('focusout', onLeave);
      root.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    // 每次渲染后同步最新 props 到 ref，并唤醒物理循环。
    // ⚠️ 不能写在渲染体里（`settingsRef.current = settings`）—— react-hooks 的
    // `refs` 规则禁止渲染期写 ref，且那样在并发渲染下也不安全。
    settingsRef.current = settings;
    clickRef.current = onCardClick;
    wakeRef.current?.();
  });

  return (
    <div
      ref={rootRef}
      className={`bounce-cards${className ? ` ${className}` : ''}`}
      style={{
        width: containerWidth,
        height: containerHeight,
        ['--bounce-cards-size' as string]: `${settings.cardSize}px`,
        ['--bounce-cards-border' as string]: `${Math.max(0, borderWidth)}px`,
        ['--bounce-cards-border-color' as string]: borderColor,
        ['--bounce-cards-radius' as string]: `${Math.max(0, radius)}px`,
        ['--bounce-cards-shadow' as string]: shadow
          ? '0 1px 2px rgba(90, 60, 30, 0.10), 0 10px 28px -6px rgba(90, 60, 30, 0.22)'
          : 'none',
        ['--bounce-cards-shadow-active' as string]: shadow
          ? '0 2px 4px rgba(90, 60, 30, 0.12), 0 22px 44px -10px rgba(90, 60, 30, 0.30)'
          : 'none',
        ...style,
      }}
    >
      {cards.map((card, i) => (
        <div
          key={i}
          ref={(el) => {
            cardRefs.current[i] = el;
          }}
          className={`bounce-cards__card${card.emoji ? ' bounce-cards__card--emoji' : ''}${
            settings.clickable ? ' bounce-cards__card--clickable' : ''
          }`}
          style={{ zIndex: i + 1 }}
          {...(settings.clickable
            ? card.emoji
              ? // ⚠️ emoji 卡**不**在卡片上设 aria-label：名称交给内部 `role="img"` 的
                // aria-label，让浏览器自己算按钮名。两处都设 → 屏幕阅读器读两遍。
                { role: 'button', tabIndex: 0 }
              : { role: 'button', tabIndex: 0, 'aria-label': card.alt || `卡片 ${i + 1}` }
            : null)}
        >
          {card.emoji ? (
            <span className="bounce-cards__emoji">
              <span className="bounce-cards__emoji-glyph" role="img" aria-label={card.alt || card.emoji}>
                {card.emoji}
              </span>
              {card.label ? <span className="bounce-cards__emoji-label">{card.label}</span> : null}
            </span>
          ) : (
            card.src && <img src={card.src} alt={card.alt} draggable={false} loading="lazy" />
          )}
        </div>
      ))}
    </div>
  );
}

export default BounceCards;

import { useLayoutEffect, useRef, useState } from 'react';

import { gsap, SCROLL_EASE } from '@/lib/landing-scroll';

import { useChartAxisHandle } from './landing-chart-axis';
import { useChartMotion } from './landing-chart-motion';
import { LANDING_LOOP_SEC, LANDING_SPAN } from './landing-motion';
import './landing-feature-charts.css';

/**
 * 落地页 · 特性卡的四个**图表**。
 *
 * 设计原则：**图形本身要携带信息**。
 * 更早一版是手绘线稿（气泡 / 锁 / 方格 / 汇流线），问题是图形不表达数据，只能当装饰，
 * 于是卡片看起来「空」。这一版每张图都把标题那句话**画成数据**：
 *   ① 记忆累积 —— 两条序列对比：普通对话每次归零（六个独立小峰）vs 心屿持续累积
 *   ② 本地存储 —— 环形仪表 100% + 四行去向台账
 *   ③ 量表分层 —— 12 根柱（浅色轨道 + 风险档填充），唯一用到语义色阶的一处
 *   ④ 三源汇流 —— 三路来源并入一条上升趋势线，可悬停读数
 *
 * ── 四张图共用的视觉语法（改前先读 CSS 顶部说明）────────────────────────
 *   · 3 条横向内网格 + 底部基线，把画布「框」起来 —— 没有框的图看起来像随手画的曲线；
 *   · 面积用**纵向渐变**（上浓下透）而不是平涂 —— 平涂会把卡片压成一块色斑；
 *   · 折线 2.25px 圆头圆角，末点一个实心圆点收尾；
 *   · 图例 / 轴标一律 12px（`--font-size-chat-time`，链上最小的字号）。
 *
 * ⚠️ 图表全部是 `aria-hidden` 的（由 `magic-bento__visual` 统一标记）——
 * 读屏用户拿到的是标题 + 描述，图表是视觉增强，**不要把关键信息只放在图里**。
 */

type Pt = [number, number];

/**
 * 四张图共用的「段落轴排期」入参（2026-10-14）。
 *
 * 不给时图表退回**独立模式**（自己建 ScrollTrigger、进视口播一次）；
 * 在 `LandingFeatures` 里则由父组件显式传入 —— 排期归轴的主人管，
 * 图表只负责「把我这段轴长映射成我的入场进度」。
 *
 * ⚠️ 这两个值只在挂载时被读一次（父组件建轴取的是快照），挂载后改无效。
 */
interface ChartAxisProps {
  /** 在段落 scrub 轴上的起点（1 单位 = 1 屏滚动）。 */
  axisAt?: number;
  /** 入场占用的轴长度。 */
  axisSpan?: number;
}

/** 读取容器实际像素尺寸。SVG 按真实尺寸绘制，不做非等比缩放（否则线宽会变形）。 */
function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => {
      const next = { w: element.clientWidth, h: element.clientHeight };
      setSize((prev) => (prev && prev.w === next.w && prev.h === next.h ? prev : next));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, size] as const;
}

/**
 * 把数值映射成 y 坐标。
 *
 * ⚠️ `domain` 必须由调用方显式给：默认取数据自身的 min/max，会把任何一组数都拉伸到满高，
 *    于是「两条序列的对比」变成两条各自归一化的线 —— 那是**假对比**（斜率被夸大）。
 *    同一张图里的多条序列必须传同一个 domain。
 */
function scaleY(domain: readonly [number, number], height: number, pad: number) {
  const [low, high] = domain;
  const span = high - low || 1;
  return (value: number) => pad + (1 - (value - low) / span) * (height - pad * 2);
}

/** 单调三次样条（Fritsch–Carlson 限幅）。`points` 必须按 x 严格升序。 */
function monotonePath(points: Pt[], height: number) {
  const count = points.length;
  const slopes: number[] = [];
  for (let i = 0; i < count - 1; i++) {
    slopes.push((points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]));
  }

  // 直接用 Catmull-Rom 会在拐点**过冲**，曲线跑到 0 以下或峰值以上 —— 对趋势数据是误导。
  const tangents = points.map((_, i) => {
    if (i === 0) return slopes[0];
    if (i === count - 1) return slopes[count - 2];
    return slopes[i - 1] * slopes[i] > 0 ? (slopes[i - 1] + slopes[i]) / 2 : 0;
  });
  for (let i = 0; i < count - 1; i++) {
    if (slopes[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
      continue;
    }
    const a = tangents[i] / slopes[i];
    const b = tangents[i + 1] / slopes[i];
    const length = a * a + b * b;
    if (length > 9) {
      const scale = 3 / Math.sqrt(length);
      tangents[i] = scale * a * slopes[i];
      tangents[i + 1] = scale * b * slopes[i];
    }
  }

  let line = `M${points[0][0].toFixed(2)},${points[0][1].toFixed(2)}`;
  const samples: Pt[] = [];
  for (let i = 0; i < count - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const third = (x1 - x0) / 3;
    const c1: Pt = [x0 + third, y0 + tangents[i] * third];
    const c2: Pt = [x1 - third, y1 - tangents[i + 1] * third];
    line += ` C${c1[0].toFixed(2)},${c1[1].toFixed(2)} ${c2[0].toFixed(2)},${c2[1].toFixed(2)} ${x1.toFixed(2)},${y1.toFixed(2)}`;
    for (let step = 0; step < 10; step++) {
      const t = step / 10;
      const u = 1 - t;
      samples.push([
        u * u * u * x0 + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * x1,
        u * u * u * y0 + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * y1,
      ]);
    }
  }
  samples.push(points[count - 1]);
  // ⚠️ 面积收到**基线**（`height - PAD`）而不是 SVG 底边：收到底边会在基线下面
  //    多出一条 7px 的色带，看起来像图没对齐。
  const base = height - PAD;
  const area = `${line} L${points[count - 1][0].toFixed(2)},${base.toFixed(2)} L${points[0][0].toFixed(2)},${base.toFixed(2)} Z`;
  return { line, area, samples };
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** 图内边距：上下各留一点，曲线不至于贴边。基线画在 `height - PAD`。 */
const PAD = 7;

/** 3 条横向内网格。 */
function ChartGrid({ width, height }: { width: number; height: number }) {
  const span = height - PAD * 2;
  return (
    <g className="feature-chart__grid">
      {[1, 2, 3].map((step) => {
        const y = PAD + (span * step) / 4;
        return <line key={step} x1="0" y1={y.toFixed(2)} x2={width} y2={y.toFixed(2)} />;
      })}
    </g>
  );
}

/** 面积渐变 + 折线 + 末点，三个图表共用的一小段 SVG。 */
function AreaSeries({ id, line, area, last }: { id: string; line: string; area: string; last: Pt }) {
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--chart-fill-top)" />
          <stop offset="100%" stopColor="var(--chart-fill-bottom)" />
        </linearGradient>
      </defs>
      <path className="feature-chart__area" style={{ fill: `url(#${id})` }} d={area} />
      <path className="feature-chart__line" d={line} />
      {/* 呼吸光晕：与末点同心，由 `useChartMotion` 的常驻循环放大淡出。 */}
      <circle className="feature-chart__tip-halo" cx={last[0].toFixed(2)} cy={last[1].toFixed(2)} r="3.5" />
      <circle className="feature-chart__tip" cx={last[0].toFixed(2)} cy={last[1].toFixed(2)} r="3.5" />
    </>
  );
}

/* ══ ① 记忆累积 ══════════════════════════════════════════════════════════ */

/**
 * 普通对话：每开一次新对话就归零。
 *
 * ⚠️ 画成**六个向右倾的锯齿**（缓升 → 垂直归零），不是一条上下对称的折线：
 *    对称折线会被眼睛读成「一条在山谷里起伏的曲线」，锯齿才读得出「每次重来」。
 *    缓升段 = 一次会话里上下文慢慢攒起来，垂直落差 = 关掉对话框，全没了。
 *
 * ⚠️ 峰值刻意压到 0.3 上下（**不是** 0.8）：一次会话能攒下的上下文本来就不多，
 *    峰拉高会变成一道抢戏的山脉，把真正要看的累积线盖过去。
 */
const MEMORY_RESET = [0.3, 0.36, 0.26, 0.4, 0.32, 0.38];
/** 心屿：上下文留在会话之间，单调累积。 */
const MEMORY_KEEP = [0.16, 0.31, 0.45, 0.6, 0.77, 0.95];
/** ⚠️ 两条序列共用这一个 domain —— 各自归一化会造出「假对比」。 */
const MEMORY_DOMAIN = [0, 1] as const;

export function MemoryChart({ axisAt = 0, axisSpan = 1 }: ChartAxisProps) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const rootRef = useRef<HTMLDivElement>(null);
  const handle = useChartAxisHandle(axisAt, axisSpan);
  const ready = Boolean(size && size.w > 16 && size.h > 16);
  const count = MEMORY_KEEP.length;

  /**
   * 入场：网格横铺 → 基线拉出 → 锯齿淡入（普通对话的「每次归零」）→
   * 累积线**被画出来** → 面积从基线长上来 → 末点弹一下。
   *
   * ⚠️ 顺序不是随便排的：先铺框、再画线、最后落点，才读得出「一张图被画出来」；
   * 反过来（线先画、框后出现）会看成「图没对齐」。
   *
   * 常驻：「普通对话」的虚线缓慢流动（一轮对话一轮对话地归零），
   * 末点光晕呼吸（这条线是「活的、还在累积」）。
   */
  useChartMotion(
    rootRef,
    ({ q, tl, draw, loop }) => {
      tl.from(q('.feature-chart__grid line'), { scaleX: 0, transformOrigin: '0% 50%', duration: LANDING_SPAN.base, stagger: 0.07 }, 0);
      tl.from(q('.feature-chart__rule'), { scaleX: 0, transformOrigin: '0% 50%', duration: LANDING_SPAN.long }, 0.05);
      tl.from(q('.feature-chart__reset'), { opacity: 0, duration: LANDING_SPAN.base }, 0.25);
      draw(q('.feature-chart__line'), { duration: LANDING_SPAN.sweep, at: 0.15 });
      // ⚠️ 面积这条**不要**给 `power2.out`：入场现在是跟着滚动位置走的连续量，
      //    out 型缓动会让「前半段长完、后半段干等」。留空 = 用时间轴的默认缓动，
      //    而那个默认**随模式变**（独立模式 out / 轴模式 inOut，见 `landing-chart-motion.ts`）。
      tl.from(q('.feature-chart__area'), { scaleY: 0, transformOrigin: '50% 100%', duration: LANDING_SPAN.sweep }, 0.35);
      tl.from(q('.feature-chart__tip'), { scale: 0, transformOrigin: '50% 50%', duration: LANDING_SPAN.base, ease: SCROLL_EASE.pop }, 1.1);
      tl.from([...q('.feature-chart__legend > *'), ...q('.feature-chart__axis > *')], { opacity: 0, y: 6, duration: LANDING_SPAN.base, stagger: 0.05 }, 0.6);

      const halo = q('.feature-chart__tip-halo');
      if (halo.length) {
        loop(
          gsap.fromTo(
            halo,
            { scale: 0.7, opacity: 0.45, transformOrigin: '50% 50%' },
            // 光晕是「呼吸」，所以用对称的 `drift` 而不是 `power2.out`：
            // out 会让每次脉冲都是「猛一下胀开、然后干等」，连起来像抽搐。
            { scale: 2.6, opacity: 0, duration: LANDING_LOOP_SEC.pulse, repeat: -1, ease: SCROLL_EASE.drift, immediateRender: false },
          ),
        );
      }
      // 虚线是 `2 3`（周期 5），走 10 = 整整两个周期，循环处看不出接缝。
      loop(gsap.fromTo(q('.feature-chart__reset'), { strokeDashoffset: '0px' }, { strokeDashoffset: '-10px', duration: LANDING_LOOP_SEC.breathe, repeat: -1, ease: 'none', immediateRender: false }));
    },
    ready,
    // 轴模式下 `attach` 给到把手，`replayOnHover` 由 hook 强制关；独立模式保持默认（指针进卡重播）。
    { attach: handle ?? undefined },
  );

  let body: React.ReactNode = null;
  if (ready && size) {
    const slot = size.w / count;
    const base = size.h - PAD;
    const yOf = scaleY(MEMORY_DOMAIN, size.h, PAD);
    const centerOf = (index: number) => (index + 0.5) * slot;
    // 两端各补一个点，让累积线从画布左缘一直铺到右缘（不然左右各空半个槽）。
    const keepPoints: Pt[] = [
      [0, yOf(MEMORY_KEEP[0])],
      ...MEMORY_KEEP.map((value, index): Pt => [centerOf(index), yOf(value)]),
      [size.w, yOf(MEMORY_KEEP[count - 1])],
    ];
    const keep = monotonePath(keepPoints, size.h);
    const reset = MEMORY_RESET.map(
      (value, index) =>
        `M${(index * slot).toFixed(2)},${base.toFixed(2)} L${((index + 1) * slot).toFixed(2)},${yOf(value).toFixed(2)} L${((index + 1) * slot).toFixed(2)},${base.toFixed(2)}`
    ).join(' ');

    body = (
      <svg viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true">
        <ChartGrid width={size.w} height={size.h} />
        <path className="feature-chart__reset" d={reset} />
        <AreaSeries id="feature-area-memory" line={keep.line} area={keep.area} last={keepPoints[keepPoints.length - 1]} />
        <line className="feature-chart__rule" x1="0" y1={base} x2={size.w} y2={base} />
      </svg>
    );
  }

  return (
    <div className="feature-chart" ref={rootRef}>
      <div className="feature-chart__legend">
        <span className="feature-chart__key feature-chart__key--muted">
          <span className="feature-chart__dot feature-chart__dot--hollow" />
          普通对话
        </span>
        <span className="feature-chart__key">
          <span className="feature-chart__dot" />
          心屿
        </span>
        <span className="feature-chart__note">对话次数</span>
      </div>
      <div className="feature-chart__plot" ref={ref}>
        {body}
      </div>
      <div className="feature-chart__axis">
        {MEMORY_KEEP.map((_, index) => (
          <span key={index}>{index + 1}</span>
        ))}
      </div>
    </div>
  );
}

/* ══ ② 本地存储环形 ══════════════════════════════════════════════════════ */

/** 数据去向台账。「三行全是 0」本身就是这张图要传达的信息。 */
const LEDGER = [
  { name: '本地存储', value: 100 },
  { name: '云端上传', value: 0 },
  { name: '第三方共享', value: 0 },
  { name: '公开排名', value: 0 },
];

const RING_TICKS = 48;

export function PrivacyGauge({ axisAt = 0, axisSpan = 1 }: ChartAxisProps) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const rootRef = useRef<HTMLDivElement>(null);
  const handle = useChartAxisHandle(axisAt, axisSpan);
  const center = size ? Math.min(size.w, size.h) / 2 : 0;
  // ⚠️ 环半径要**让出刻度圈的位置**：刻度画在 `radius + 6 … radius + 9`，
  //    留 10px 余量才不会被 SVG 视口裁掉（SVG 默认 `overflow: hidden`）。
  const radius = Math.max(0, center - 10);
  const circumference = 2 * Math.PI * radius;

  /**
   * 入场：刻度一圈点起来 → 轨道缩放落位 → **圆环从 0 扫到满圈** →
   * 中央数字 0 → 100 滚上去 → 右侧台账四行依次滑入。
   *
   * ⚠️ 圆环扫动改的是 **SVG 属性** 而不是 CSS：`stroke-dashoffset` 在 CSS 里
   * 是 `<length>|<percentage>`，React 那边也是按属性给的（见下面 JSX）。
   * 用 `attr:` 才和 React 写的是同一个值域，不会出现「属性 0.02×周长、
   * 样式 0×周长，两套值互相打架」。
   *
   * 常驻：`__ring-pulse` 是一圈很淡的断线，慢慢绕环走 —— 仪表是「在测」的，
   * 不是一张画好的静图。
   */
  useChartMotion(
    rootRef,
    ({ q, tl, count, loop }) => {
      tl.from(q('.feature-chart__ring-ticks line'), { opacity: 0, duration: LANDING_SPAN.base, stagger: { each: 0.006, from: 'start' } }, 0);
      tl.from(q('.feature-chart__ring-track'), { scale: 0.86, opacity: 0, transformOrigin: '50% 50%', duration: LANDING_SPAN.long }, 0.1);

      const ring = q('.feature-chart__ring-value')[0];
      if (ring) {
        tl.fromTo(
          ring,
          { attr: { 'stroke-dashoffset': circumference } },
          // 「扫过」和主线描边、数字滚动统一到 `sweep`：全页的「过程」看起来一样长。
          { attr: { 'stroke-dashoffset': circumference * 0.02 }, duration: LANDING_SPAN.sweep, ease: SCROLL_EASE.cross },
          0.2,
        );
      }

      tl.from(q('.feature-chart__ring-label'), { opacity: 0, scale: 0.84, transformOrigin: '50% 50%', duration: LANDING_SPAN.long, ease: SCROLL_EASE.pop }, 0.95);
      count(q('.feature-chart__ring-figure')[0], 100, { suffix: '%', duration: LANDING_SPAN.sweep, at: 0.5 });
      tl.from(q('.feature-chart__ledger-row'), { opacity: 0, x: 12, duration: LANDING_SPAN.base, stagger: 0.09 }, 0.55);

      const pulse = q('.feature-chart__ring-pulse');
      if (pulse.length) {
        loop(gsap.to(pulse, { rotation: 360, transformOrigin: '50% 50%', duration: LANDING_LOOP_SEC.orbit, repeat: -1, ease: 'none' }));
      }
    },
    Boolean(size && center > 10),
    { attach: handle ?? undefined },
  );

  return (
    <div className="feature-chart" ref={rootRef}>
      <div className="feature-chart__ring-row">
        <div className="feature-chart__ring" ref={ref}>
          {size && center > 10 && (
            <>
              <svg viewBox={`0 0 ${center * 2} ${center * 2}`} aria-hidden="true">
                <g className="feature-chart__ring-ticks" transform={`translate(${center} ${center})`}>
                  {Array.from({ length: RING_TICKS }, (_, index) => {
                    const angle = (index / RING_TICKS) * Math.PI * 2;
                    const inner = radius + 6;
                    const outer = radius + 9;
                    return (
                      <line
                        key={index}
                        x1={(Math.cos(angle) * inner).toFixed(2)}
                        y1={(Math.sin(angle) * inner).toFixed(2)}
                        x2={(Math.cos(angle) * outer).toFixed(2)}
                        y2={(Math.sin(angle) * outer).toFixed(2)}
                        opacity={index % 6 === 0 ? 1 : 0.4}
                      />
                    );
                  })}
                </g>
                <circle className="feature-chart__ring-track" cx={center} cy={center} r={radius} />
                {/* 常驻：很淡的一圈断线，慢慢绕环走（「仪表在测」）。 */}
                <circle
                  className="feature-chart__ring-pulse"
                  cx={center}
                  cy={center}
                  r={radius}
                  strokeDasharray="2 26"
                />
                <circle
                  className="feature-chart__ring-value"
                  cx={center}
                  cy={center}
                  r={radius}
                  strokeDasharray={circumference}
                  // 留 2% 的缺口，让「一整圈」看得出有起点，不是画歪的实心圆。
                  strokeDashoffset={circumference * 0.02}
                />
              </svg>
              <span className="feature-chart__ring-label">
                <span className="feature-chart__ring-figure">100%</span>
                <span className="feature-chart__ring-caption">仅存于本机</span>
              </span>
            </>
          )}
        </div>
        <div className="feature-chart__ledger">
          {LEDGER.map((row) => (
            <div className="feature-chart__ledger-row" key={row.name}>
              <span className="feature-chart__ledger-name">{row.name}</span>
              <span className="feature-chart__ledger-rule" />
              <span
                className={
                  row.value === 0
                    ? 'feature-chart__ledger-value feature-chart__ledger-value--zero'
                    : 'feature-chart__ledger-value'
                }
              >
                {row.value}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ══ ③ 量表分层柱 ════════════════════════════════════════════════════════ */

type Tier = 'low' | 'mid' | 'high';

/**
 * 12 个量表。`value` 是「作答完整度」，`tier` 是该量表当前的风险档 ——
 * 两者刻意不同步：**完整度高不代表风险高**，这正是卡片要说的「附风险分层」。
 */
const SCALES: { value: number; tier: Tier }[] = [
  { value: 0.93, tier: 'high' },
  { value: 0.81, tier: 'mid' },
  { value: 0.7, tier: 'mid' },
  { value: 0.62, tier: 'low' },
  { value: 0.58, tier: 'mid' },
  { value: 0.52, tier: 'low' },
  { value: 0.44, tier: 'low' },
  { value: 0.38, tier: 'low' },
  { value: 0.35, tier: 'low' },
  { value: 0.31, tier: 'low' },
  { value: 0.28, tier: 'low' },
  { value: 0.22, tier: 'low' },
];

const TIER_LABEL: Record<Tier, string> = { low: '低', mid: '中', high: '高' };

export function ScaleBars({ axisAt = 0, axisSpan = 1 }: ChartAxisProps) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const rootRef = useRef<HTMLDivElement>(null);
  const handle = useChartAxisHandle(axisAt, axisSpan);
  const gap = 4;
  const barWidth = size ? (size.w - gap * (SCALES.length - 1)) / SCALES.length : 0;
  // 高光带的宽度：太窄像一道划痕，太宽就没有「扫过」的感觉。
  const shimmerWidth = size ? Math.max(28, size.w * 0.26) : 0;

  /**
   * 入场：网格横铺 → 轨道淡入（先给「满量程」的参照）→ **12 根柱从基线长起来**。
   *
   * ⚠️ 柱子用 `scaleY` + `transformOrigin: '50% 100%'`（底部），**不要**去动 `height`：
   * 动 height 会同时改 `y` 才能贴住基线，两个属性一起补间，中间帧会抖。
   *
   * 常驻：一道很淡的高光从左扫到右。⚠️ 用 `<clipPath>` 兜住 —— 画布是
   * `overflow: visible`（末点光晕要伸出画布），不裁的话高光会扫到卡片内边距上去。
   */
  useChartMotion(
    rootRef,
    ({ q, tl, loop }) => {
      tl.from(q('.feature-chart__grid line'), { scaleX: 0, transformOrigin: '0% 50%', duration: LANDING_SPAN.base, stagger: 0.06 }, 0);
      tl.from(q('.feature-chart__rule'), { scaleX: 0, transformOrigin: '0% 50%', duration: LANDING_SPAN.long }, 0.05);
      tl.from(q('.feature-chart__bar-track'), { opacity: 0, duration: LANDING_SPAN.base, stagger: 0.02 }, 0.05);
      // ⚠️ 同上：柱子也不给 `power3.out`（原来的一次性播放手感）—— 留空走模式默认缓动。
      tl.from(q('.feature-chart__bar'), { scaleY: 0, transformOrigin: '50% 100%', duration: LANDING_SPAN.sweep, stagger: 0.05 }, 0.2);
      tl.from(q('.feature-chart__legend > *'), { opacity: 0, y: 5, duration: LANDING_SPAN.base, stagger: 0.07 }, 0.7);

      const shimmer = q('.feature-chart__shimmer')[0];
      if (shimmer && size) {
        loop(
          gsap.fromTo(
            shimmer,
            { attr: { x: -shimmerWidth } },
            // 「扫过」是对称的来回，用 `drift` 而不是 `power1.inOut` —— 后者两端不对称，
            // 扫过去快、扫回来慢，连看几轮会觉得在「赶」。
            // 扫 1.9s + 停 1.1s = **3.0s 周期**，与三步那张卡的高光带同拍。
            { attr: { x: size.w }, duration: LANDING_LOOP_SEC.pulse, repeat: -1, repeatDelay: LANDING_LOOP_SEC.gap, ease: SCROLL_EASE.drift, immediateRender: false },
          ),
        );
      }
    },
    Boolean(size && barWidth > 1),
    { attach: handle ?? undefined },
  );

  return (
    <div className="feature-chart" ref={rootRef}>
      <div className="feature-chart__plot" ref={ref}>
        {size && barWidth > 1 && (
          <svg viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true">
            <defs>
              <clipPath id="feature-bars-clip">
                <rect x="0" y="0" width={size.w} height={size.h} />
              </clipPath>
              <linearGradient id="feature-shimmer" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="hsl(var(--card))" stopOpacity="0" />
                <stop offset="50%" stopColor="hsl(var(--card))" stopOpacity="0.5" />
                <stop offset="100%" stopColor="hsl(var(--card))" stopOpacity="0" />
              </linearGradient>
            </defs>
            <ChartGrid width={size.w} height={size.h} />
            {SCALES.map((scale, index) => {
              const x = index * (barWidth + gap);
              const trackTop = PAD;
              const trackHeight = size.h - PAD * 2;
              const height = Math.max(3, scale.value * trackHeight);
              return (
                <g key={index}>
                  {/* 轨道：给每根柱一个「满量程」的参照，不然一排柱子只是高低不一的色块。 */}
                  <rect
                    className="feature-chart__bar-track"
                    x={x.toFixed(2)}
                    y={trackTop.toFixed(2)}
                    width={barWidth.toFixed(2)}
                    height={trackHeight.toFixed(2)}
                    rx="2"
                  />
                  <rect
                    className={`feature-chart__bar feature-chart__tier-${scale.tier}`}
                    x={x.toFixed(2)}
                    y={(size.h - PAD - height).toFixed(2)}
                    width={barWidth.toFixed(2)}
                    height={height.toFixed(2)}
                    rx="2"
                  />
                </g>
              );
            })}
            <line className="feature-chart__rule" x1="0" y1={size.h - PAD} x2={size.w} y2={size.h - PAD} />
            <g clipPath="url(#feature-bars-clip)">
              <rect
                className="feature-chart__shimmer"
                x={-shimmerWidth}
                y="0"
                width={shimmerWidth}
                height={size.h}
                fill="url(#feature-shimmer)"
              />
            </g>
          </svg>
        )}
      </div>
      <div className="feature-chart__legend">
        <span className="feature-chart__note">作答完整度</span>
        {(['low', 'mid', 'high'] as Tier[]).map((tier) => (
          <span className={`feature-chart__key feature-chart__tier-${tier}`} key={tier}>
            <span className="feature-chart__dot" />
            {TIER_LABEL[tier]}风险
          </span>
        ))}
      </div>
    </div>
  );
}

/* ══ ④ 三源汇流 ══════════════════════════════════════════════════════════ */

/** 汇流后的趋势线（12 周）。 */
const TREND = [2.1, 2.5, 2.9, 3.6, 4.2, 4.9, 5.5, 6.1, 6.8, 7.4, 8.3, 9.4];
/**
 * ⚠️ 固定成 0–10（量表分值的满分），**不要**让曲线自己拉伸到满高：
 * 自动归一化会让「从 2.1 涨到 9.4」看起来和「从 0 涨到 10」一样陡，夸大了斜率。
 */
const TREND_DOMAIN = [0, 10] as const;
/** 三路来源：从左侧不同高度切入，在 x≈26% 处并入主线。 */
const SOURCES = [0.88, 0.44, 0.1];
/** 汇入点（占全长比例）。 */
const MERGE_AT = 0.26;
/** 轴标：只在头 / 中 / 尾标三处，避免 12 个数字把轴挤满。 */
const TREND_TICKS = ['第 1 周', '第 6 周', '第 12 周'];

export function TrendChart({ axisAt = 0, axisSpan = 1 }: ChartAxisProps) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const rootRef = useRef<HTMLDivElement>(null);
  const handle = useChartAxisHandle(axisAt, axisSpan);
  const lineRef = useRef<SVGLineElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const valueRef = useRef<HTMLSpanElement>(null);
  const noteRef = useRef<HTMLSpanElement>(null);

  const ready = Boolean(size && size.w > 16 && size.h > 16);
  const shape = ready && size ? monotonePath(TREND.map((v, i): Pt => [(i / (TREND.length - 1)) * size.w, scaleY(TREND_DOMAIN, size.h, PAD)(v)]), size.h) : null;

  /**
   * 入场：网格横铺 → **三路来源依次画进来** → 主线画出来 → 面积从基线长上来 →
   * 汇入竖线落下 → 末点弹一下；读数同步从 0.0 滚到 9.4。
   *
   * ⚠️ 来源线画完必须把 `stroke-dasharray` **交还给 CSS**（`handoffDash`）：
   * 「画出来」要的是整条实线（dasharray = 全长），「常驻流动」要的是 CSS 里
   * 那串 `3 4` 的短虚线。两套 dasharray 不能共存，画完就得让 CSS 的值收回去。
   *
   * ⚠️ 这里**原本写的是 `tl.set(sources, { clearProps: … })`，那是个 GSAP 陷阱**：
   *    `clearProps` 会在**建时间轴那一刻**就执行，位置参数、`immediateRender: false`、
   *    甚至换成 `to()` 都拦不住（2026-10-14 三种写法逐一验过，行为一致）。
   *    而 `strokeDasharray` 只出现在 `draw()` 的 `from` 里（`to` 只补间 dashoffset），
   *    GSAP 对「只在 from 里出现的属性」只写一次、之后不再管理 —— 清掉就再也没写回来。
   *    净效果：三路来源**从第一帧起就是可见的虚线**，「三路依次画进来」整个失效；
   *    在 pin 住的段落里尤其刺眼（趋势图还没轮到，三条线已经挂在那儿了）。
   *    改用 `handoffDash` 之后属性一直在 GSAP 手里，正着放、倒着放都成立。
   *
   * ⚠️ `replayOnHover: false` —— 这张图指针进去是要**读数**的（scrub），
   * 再叠一个重播会让人不敢把鼠标放上去。
   */
  useChartMotion(
    rootRef,
    ({ q, tl, draw, count, loop }) => {
      tl.from(q('.feature-chart__grid line'), { scaleX: 0, transformOrigin: '0% 50%', duration: LANDING_SPAN.base, stagger: 0.06 }, 0);

      const sources = q('.feature-chart__source');
      draw(sources, { duration: LANDING_SPAN.long, at: 0.15, stagger: 0.12, handoffDash: true });

      draw(q('.feature-chart__line'), { duration: LANDING_SPAN.sweep, at: 0.45 });
      // ⚠️ 同记忆图：面积不给 out 型缓动（入场是滚动驱动的连续量）。
      tl.from(q('.feature-chart__area'), { scaleY: 0, transformOrigin: '50% 100%', duration: LANDING_SPAN.sweep }, 0.65);
      tl.from(q('.feature-chart__merge'), { scaleY: 0, transformOrigin: '50% 0%', duration: LANDING_SPAN.base }, 0.95);
      tl.from(q('.feature-chart__merge-label'), { opacity: 0, y: -4, duration: LANDING_SPAN.base }, 1.05);
      tl.from(q('.feature-chart__tip'), { scale: 0, transformOrigin: '50% 50%', duration: LANDING_SPAN.base, ease: SCROLL_EASE.pop }, 1.6);
      tl.from(q('.feature-chart__legend > *'), { opacity: 0, y: 5, duration: LANDING_SPAN.base, stagger: 0.06 }, 0.8);
      count(q('.feature-chart__readout-value')[0], TREND[TREND.length - 1], { decimals: 1, duration: LANDING_SPAN.sweep, at: 0.6 });

      const halo = q('.feature-chart__tip-halo');
      if (halo.length) {
        loop(
          gsap.fromTo(
            halo,
            { scale: 0.7, opacity: 0.45, transformOrigin: '50% 50%' },
            { scale: 2.6, opacity: 0, duration: LANDING_LOOP_SEC.pulse, repeat: -1, ease: SCROLL_EASE.drift, immediateRender: false },
          ),
        );
      }
      // 三路线各有各的流速，才像「三路数据在往里汇」。虚线 `3 4`（周期 7），走 -7 无缝。
      sources.forEach((source, index) => {
        loop(
          gsap.fromTo(
            source,
            { strokeDashoffset: '0px' },
            { strokeDashoffset: '-7px', duration: LANDING_LOOP_SEC.flow + index * 0.25, repeat: -1, ease: 'none', immediateRender: false },
          ),
        );
      });
    },
    ready,
    // 轴模式下 `attach` 给到把手（hook 会强制关掉指针重播）；
    // 独立模式下这张图**依然**要 `replayOnHover: false` —— 指针进去是要读数的。
    { attach: handle ?? undefined, replayOnHover: false },
  );

  const sampleAt = (samples: Pt[], x: number) => {
    let index = 1;
    while (index < samples.length - 1 && samples[index][0] < x) index++;
    const [x0, y0] = samples[index - 1];
    const [x1, y1] = samples[index];
    const t = x1 === x0 ? 0 : clamp((x - x0) / (x1 - x0), 0, 1);
    return y0 + (y1 - y0) * t;
  };

  const scrub = (event: React.PointerEvent<HTMLDivElement>) => {
    const plot = ref.current;
    const line = lineRef.current;
    const dot = dotRef.current;
    if (!shape || !plot || !line || !dot) return;
    const rect = plot.getBoundingClientRect();
    const x = clamp(event.clientX - rect.left, 0, rect.width);
    const y = sampleAt(shape.samples, x);
    const position = (x / Math.max(1, rect.width)) * (TREND.length - 1);
    const index = Math.floor(position);
    const next = Math.min(TREND.length - 1, index + 1);
    const value = TREND[index] + (TREND[next] - TREND[index]) * (position - index);

    rootRef.current?.classList.add('feature-chart--scrubbing');
    line.setAttribute('x1', x.toFixed(1));
    line.setAttribute('x2', x.toFixed(1));
    dot.setAttribute('cx', x.toFixed(1));
    dot.setAttribute('cy', y.toFixed(1));
    if (valueRef.current) valueRef.current.textContent = value.toFixed(1);
    if (noteRef.current) noteRef.current.textContent = `第 ${Math.round(position) + 1} 周`;
  };

  const rest = () => {
    rootRef.current?.classList.remove('feature-chart--scrubbing');
    if (valueRef.current) valueRef.current.textContent = TREND[TREND.length - 1].toFixed(1);
    if (noteRef.current) noteRef.current.textContent = '本周';
  };

  return (
    <div className="feature-chart" ref={rootRef}>
      <div className="feature-chart__legend">
        <span className="feature-chart__readout">
          <span className="feature-chart__readout-value" ref={valueRef}>
            {TREND[TREND.length - 1].toFixed(1)}
          </span>
          <span className="feature-chart__readout-note" ref={noteRef}>
            本周
          </span>
        </span>
        <span className="feature-chart__key feature-chart__key--muted">测评 · 打卡 · 情绪</span>
        <span className="feature-chart__note">满分 10</span>
      </div>
      <div className="feature-chart__plot" ref={ref} onPointerMove={scrub} onPointerDown={scrub} onPointerLeave={rest}>
        {shape && size && (
          <>
            <svg viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true">
              <ChartGrid width={size.w} height={size.h} />
              {SOURCES.map((start, index) => {
                const endX = size.w * MERGE_AT;
                const endY = sampleAt(shape.samples, endX);
                const startY = PAD + start * (size.h - PAD * 2);
                return (
                  <path
                    key={index}
                    className="feature-chart__source"
                    style={{ opacity: 0.62 - index * 0.16 }}
                    d={`M0,${startY.toFixed(2)} C${(endX * 0.45).toFixed(2)},${startY.toFixed(2)} ${(endX * 0.7).toFixed(2)},${endY.toFixed(2)} ${endX.toFixed(2)},${endY.toFixed(2)}`}
                  />
                );
              })}
              <AreaSeries
                id="feature-area-trend"
                line={shape.line}
                area={shape.area}
                last={[size.w, sampleAt(shape.samples, size.w)]}
              />
              <line className="feature-chart__merge" x1={size.w * MERGE_AT} y1="0" x2={size.w * MERGE_AT} y2={size.h} />
              <line className="feature-chart__rule" x1="0" y1={size.h - PAD} x2={size.w} y2={size.h - PAD} />
              <line className="feature-chart__scrub" ref={lineRef} x1="0" y1="0" x2="0" y2={size.h - PAD} />
              <circle className="feature-chart__scrub-dot" ref={dotRef} cx="0" cy="0" r="4" />
            </svg>
            <span className="feature-chart__merge-label" style={{ left: `${MERGE_AT * 100}%` }}>
              三源汇入
            </span>
          </>
        )}
      </div>
      <div className="feature-chart__axis feature-chart__axis--spread">
        {TREND_TICKS.map((tick) => (
          <span key={tick}>{tick}</span>
        ))}
      </div>
    </div>
  );
}

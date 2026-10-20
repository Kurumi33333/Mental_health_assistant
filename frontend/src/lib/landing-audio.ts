import { useSyncExternalStore } from 'react';

/**
 * 落地页音效引擎 —— 纯 WebAudio 合成，**没有任何音频资源文件，也没有新依赖**。
 *
 * ## 设计纪律（改前先读）
 *
 * 1. **默认静音**：只有用户点了声音开关才会创建 `AudioContext`（同时满足浏览器的
 *    手势要求）；刷新后仍保持关闭到下一次手势。心理健康产品不该「突然出声」。
 * 2. **同一个调式**：所有音高取自 C 大调五声音阶，任何叠加都不会不协和。
 * 3. **音色分五类**，每类解决一种「手感」，调用方按语义取，不要自己拼音色：
 *    - 低沉 `low`   ：`thump` 心跳 / `boom` 重击 / `drone` 长低鸣 —— 重量、安心、落定
 *    - 绵长 `long`  ：`swell` 渐强 / `shimmer` 铃云 / `breathe` 呼吸铺底 —— 氛围、转场
 *    - 短促 `short` ：`tick` / `key` / `flap` / `click` —— 反馈、节拍、文字与数字
 *    - 明亮 `bright`：`bell` / `sparkle` / `ding` —— 完成、奖励、强调
 *    - 灵动 `playful`：`bubble` / `boing` / `glug` / `jelly` / `pop` —— 弹性、液体、俏皮
 * 4. **音量克制**：master 0.55，单音 ≤ 0.2；高频反馈全部过 `gate()` 限流，
 *    快速划过一排元素时不会变成噪音。
 * 5. 纯副作用，无 UI 状态；React 侧只通过 `useLandingSound()` 订阅 `enabled`。
 */

const STORAGE_KEY = 'landing-sound';

/** C 大调五声音阶（C D E G A），跨三个八度：低 → 高。 */
const P = [
  98.0, 110.0, 130.81, 164.81, 196.0, 220.0, 261.63, 329.63, 392.0, 440.0, 523.25, 659.25, 783.99, 880.0,
  1046.5, 1318.5, 1568.0,
];
const at = (i: number) => P[Math.max(0, Math.min(P.length - 1, Math.round(i)))];

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let reverbSend: GainNode | null = null;
let enabled = false;
let remembered = false;
let noiseBuffer: AudioBuffer | null = null;
const listeners = new Set<() => void>();
const lastFired = new Map<string, number>();

try {
  remembered = localStorage.getItem(STORAGE_KEY) === 'on';
} catch {
  /* 隐私模式 / 禁用存储：忽略 */
}

const emit = () => listeners.forEach((fn) => fn());

/** 限流：同一个 key 在 `ms` 内只放行一次。 */
function gate(key: string, ms: number) {
  const now = performance.now();
  if (now - (lastFired.get(key) ?? -Infinity) < ms) return false;
  lastFired.set(key, now);
  return true;
}

function ensureContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = 0.55;
  // 总线末端挂一个软压缩器：多个音同时响时不削波
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 4;
  master.connect(comp);
  comp.connect(ctx.destination);

  // 廉价「房间感」：两条反馈延迟叠成短混响尾巴，让合成音不干巴
  reverbSend = ctx.createGain();
  reverbSend.gain.value = 0.35;
  const tails: Array<[number, number]> = [
    [0.113, 0.4],
    [0.187, 0.32],
    [0.271, 0.24],
  ];
  tails.forEach(([time, feedback]) => {
    const delay = ctx!.createDelay(1);
    delay.delayTime.value = time;
    const fb = ctx!.createGain();
    fb.gain.value = feedback;
    const damp = ctx!.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2600;
    reverbSend!.connect(delay);
    delay.connect(damp);
    damp.connect(fb);
    fb.connect(delay);
    damp.connect(master!);
  });

  const length = ctx.sampleRate * 1;
  noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return ctx;
}

/** 仅在已开启且上下文可用时返回，所有发声函数以此为闸门。 */
function live() {
  if (!enabled || !ctx || !master || !reverbSend) return null;
  if (ctx.state === 'suspended') void ctx.resume();
  return { c: ctx, out: master, send: reverbSend };
}

interface ToneOpts {
  gain?: number;
  attack?: number;
  decay?: number;
  wet?: number;
  delay?: number;
  type?: OscillatorType;
  /** 在 decay 时间内把音高滑到这个频率（弹性 / 液体音的核心） */
  glideTo?: number;
  /** 泛音 [倍率, 音量, 波形?] */
  partials?: Array<[number, number]>;
  /** 颤音深度（Hz）与速率 */
  vibrato?: [number, number];
}

/** 一个带包络的音：基音 + 可选泛音 + 可选滑音 / 颤音，可送混响。 */
function tone(freq: number, o: ToneOpts = {}) {
  const g = live();
  if (!g) return;
  const { c, out, send } = g;
  const {
    gain = 0.14,
    attack = 0.012,
    decay = 1.1,
    wet = 0.7,
    delay = 0,
    type = 'sine',
    glideTo,
    partials = [
      [2, 0.2],
      [3.01, 0.05],
    ],
    vibrato,
  } = o;
  const t = c.currentTime + delay;
  const env = c.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(gain, t + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  env.connect(out);
  if (wet > 0) {
    const sendGain = c.createGain();
    sendGain.gain.value = wet;
    env.connect(sendGain);
    sendGain.connect(send);
  }
  const end = t + attack + decay + 0.05;
  [[1, 1] as [number, number], ...partials].forEach(([mult, level]) => {
    const osc = c.createOscillator();
    osc.type = mult === 1 ? type : 'sine';
    osc.frequency.setValueAtTime(freq * mult, t);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, glideTo * mult), t + attack + decay * 0.85);
    if (vibrato) {
      const lfo = c.createOscillator();
      lfo.frequency.value = vibrato[1];
      const depth = c.createGain();
      depth.gain.value = vibrato[0] * mult;
      lfo.connect(depth);
      depth.connect(osc.frequency);
      lfo.start(t);
      lfo.stop(end);
    }
    const lv = c.createGain();
    lv.gain.value = level;
    osc.connect(lv);
    lv.connect(env);
    osc.start(t);
    osc.stop(end);
  });
}

/** 钟 / 铃：非整数倍泛音（金属感），高阶泛音衰减更快。 */
function bellTone(freq: number, { gain = 0.12, decay = 2.2, delay = 0, wet = 0.9 } = {}) {
  const g = live();
  if (!g) return;
  const parts: Array<[number, number, number]> = [
    [1, 1, 1],
    [2.76, 0.45, 0.6],
    [5.4, 0.22, 0.36],
    [8.93, 0.1, 0.22],
  ];
  parts.forEach(([mult, level, life]) => {
    tone(freq * mult, { gain: gain * level, attack: 0.004, decay: decay * life, delay, wet, partials: [] });
  });
}

interface NoiseOpts {
  from: number;
  to: number;
  q?: number;
  gain?: number;
  attack?: number;
  length?: number;
  type?: BiquadFilterType;
  delay?: number;
  wet?: number;
}

/** 滤波噪声（撕纸 / 风声 / 拍打的基础）。 */
function noise({ from, to, q = 1.2, gain = 0.1, attack = 0.02, length = 0.3, type = 'bandpass', delay = 0, wet = 0 }: NoiseOpts) {
  const g = live();
  if (!g || !noiseBuffer) return;
  const { c, out, send } = g;
  const t = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + length);
  const env = c.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(gain, t + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t + length);
  src.connect(filter);
  filter.connect(env);
  env.connect(out);
  if (wet > 0) {
    const w = c.createGain();
    w.gain.value = wet;
    env.connect(w);
    w.connect(send);
  }
  src.start(t);
  src.stop(t + length + 0.05);
}

// ── 呼吸铺底（ambient pad）──────────────────────────────────────────
let pad: { gain: GainNode; filter: BiquadFilterNode; stop: () => void } | null = null;

function ensurePad() {
  const g = live();
  if (!g || pad) return;
  const { c, out, send } = g;
  const gain = c.createGain();
  gain.gain.value = 0.0001;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 380;
  filter.Q.value = 0.4;
  const oscs = [130.81, 196.0, 329.63].flatMap((f, i) =>
    [-4, 4].map((cents) => {
      const osc = c.createOscillator();
      osc.type = i === 2 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = cents;
      const level = c.createGain();
      level.gain.value = i === 2 ? 0.18 : 0.3;
      osc.connect(level);
      level.connect(filter);
      osc.start();
      return osc;
    }),
  );
  filter.connect(gain);
  gain.connect(out);
  const wet = c.createGain();
  wet.gain.value = 0.5;
  gain.connect(wet);
  wet.connect(send);
  pad = {
    gain,
    filter,
    stop: () => {
      const t = c.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setTargetAtTime(0.0001, t, 0.4);
      window.setTimeout(() => {
        oscs.forEach((o) => {
          try {
            o.stop();
          } catch {
            /* 已停止 */
          }
        });
        gain.disconnect();
      }, 2000);
    },
  };
}

/** 琶音：按音阶下标依次弹出。 */
function arp(indices: number[], step: number, o: ToneOpts = {}) {
  indices.forEach((idx, n) => tone(at(idx), { ...o, delay: (o.delay ?? 0) + n * step }));
}

export const landingAudio = {
  get enabled() {
    return enabled;
  },
  get remembered() {
    return remembered;
  },

  /** 必须在用户手势（点击）里调用。 */
  async enable() {
    const c = ensureContext();
    if (!c) return false;
    await c.resume();
    enabled = true;
    remembered = true;
    try {
      localStorage.setItem(STORAGE_KEY, 'on');
    } catch {
      /* 忽略 */
    }
    emit();
    // 开启确认：低音落定 + 三音上行
    landingAudio.thump(0.6);
    arp([9, 10, 12], 0.09, { gain: 0.09, decay: 1.2 });
    return true;
  },

  disable() {
    enabled = false;
    remembered = false;
    pad?.stop();
    pad = null;
    try {
      localStorage.setItem(STORAGE_KEY, 'off');
    } catch {
      /* 忽略 */
    }
    emit();
  },

  // ═══ 低沉 ═══════════════════════════════════════════════════════
  /** 心跳：lub-dub 两拍，亚低频正弦 + 快速下滑，像隔着衣服听到的心跳。 */
  thump(strength = 1) {
    const hit = (delay: number, f: number, gain: number) =>
      tone(f, { gain: gain * strength, attack: 0.008, decay: 0.34, wet: 0.25, glideTo: f * 0.55, delay, partials: [[2, 0.12]] });
    hit(0, 78, 0.34);
    hit(0.2, 66, 0.24);
  },

  /** 重击：低频冲击 + 一小团低通噪声尾，用于「落定 / 完成」。 */
  boom() {
    tone(72, { gain: 0.34, attack: 0.006, decay: 1.1, wet: 0.6, glideTo: 38, partials: [[2, 0.1]] });
    noise({ from: 380, to: 70, q: 0.7, gain: 0.16, attack: 0.004, length: 0.7, type: 'lowpass', wet: 0.4 });
  },

  /** 长低鸣：两把失谐锯齿过低通缓慢张开再合上，用于进入深色段 / 章节切换。 */
  drone(seconds = 3.2) {
    const g = live();
    if (!g || !gate('drone', 1500)) return;
    const { c, out, send } = g;
    const t = c.currentTime;
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.1, t + seconds * 0.45);
    env.gain.linearRampToValueAtTime(0.0001, t + seconds);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 2;
    lp.frequency.setValueAtTime(140, t);
    lp.frequency.linearRampToValueAtTime(900, t + seconds * 0.45);
    lp.frequency.linearRampToValueAtTime(160, t + seconds);
    lp.connect(env);
    env.connect(out);
    const w = c.createGain();
    w.gain.value = 0.6;
    env.connect(w);
    w.connect(send);
    [65.41, 98.0].forEach((f) =>
      [-6, 6].forEach((d) => {
        const o = c.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f;
        o.detune.value = d;
        o.connect(lp);
        o.start(t);
        o.stop(t + seconds + 0.1);
      }),
    );
  },

  // ═══ 绵长 ═══════════════════════════════════════════════════════
  /** 渐强：噪声过带通由低扫到高 + 上行和声，用于滚动转场 / 蓄力。 */
  swell(seconds = 1.6) {
    noise({ from: 220, to: 3200, q: 0.8, gain: 0.1, attack: seconds * 0.7, length: seconds, wet: 0.5 });
    tone(at(7), { gain: 0.07, attack: seconds * 0.6, decay: seconds * 0.9, glideTo: at(10), wet: 0.9 });
  },

  /** 铃云：一把高音钟依次浮现并拖出长长的混响尾，用于「完成 / 揭晓」。 */
  shimmer() {
    [11, 13, 14, 12].forEach((idx, n) => bellTone(at(idx), { gain: 0.07, decay: 3.2, delay: n * 0.16, wet: 1 }));
  },

  /**
   * 呼吸铺底。`level` 0..1，`seconds` 为到达所需时间 —— 由呼吸球的 GSAP 时间轴
   * 在「吸气 / 呼气」两个节点调用，所以铺底的起伏和画面严格同拍。
   */
  breathe(level: number, seconds: number) {
    if (!live()) return;
    ensurePad();
    if (!pad || !ctx) return;
    const t = ctx.currentTime;
    pad.gain.gain.cancelScheduledValues(t);
    pad.gain.gain.setValueAtTime(Math.max(0.0001, pad.gain.gain.value), t);
    pad.gain.gain.linearRampToValueAtTime(0.0001 + level * 0.11, t + seconds);
    pad.filter.frequency.cancelScheduledValues(t);
    pad.filter.frequency.setValueAtTime(pad.filter.frequency.value, t);
    pad.filter.frequency.linearRampToValueAtTime(320 + level * 900, t + seconds);
  },

  // ═══ 短促 ═══════════════════════════════════════════════════════
  /** 悬停 / 划过：极轻的一声「嗒」，音高随 index 游走，扫过一排就是一小段旋律。 */
  tick(index = 0) {
    if (!gate('tick', 45)) return;
    tone(at(9 + (index % 5)), { gain: 0.045, attack: 0.003, decay: 0.22, wet: 0.45, partials: [] });
  },

  /** 打字键：圆润的木质敲击，音高随字序爬升，一行字出现 = 一串轻快的敲击。 */
  key(i = 0) {
    if (!gate('key', 28)) return;
    tone(at(7 + (i % 6)), { gain: 0.05, attack: 0.002, decay: 0.12, wet: 0.3, type: 'triangle', partials: [[2, 0.15]] });
    noise({ from: 3200, to: 1200, q: 1, gain: 0.03, attack: 0.001, length: 0.04 });
  },

  /** 乱码闪动（Shuffle / Glitch）：连续的细碎电子点，音高随机。 */
  scramble() {
    if (!gate('scramble', 38)) return;
    tone(at(8 + Math.floor(Math.random() * 8)), { gain: 0.03, attack: 0.002, decay: 0.07, wet: 0.2, type: 'square', partials: [] });
  },

  /** 翻页牌（Split-Flap）：塑料牌拍落的「咔嗒」—— 极短噪声 + 一个低点。 */
  flap() {
    if (!gate('flap', 22)) return;
    noise({ from: 5200, to: 1800, q: 0.9, gain: 0.07, attack: 0.001, length: 0.05, type: 'highpass' });
    tone(at(5), { gain: 0.05, attack: 0.002, decay: 0.07, wet: 0.1, partials: [] });
  },

  /** 通用点击：干脆的一下。 */
  click() {
    tone(at(8), { gain: 0.08, attack: 0.002, decay: 0.12, wet: 0.2, type: 'triangle', partials: [[2, 0.2]] });
    noise({ from: 2600, to: 900, q: 1, gain: 0.04, attack: 0.001, length: 0.05 });
  },

  /** 开关：on 上行、off 下行，两个短音。 */
  toggle(on: boolean) {
    const [a, b] = on ? [8, 11] : [11, 7];
    tone(at(a), { gain: 0.08, decay: 0.2, wet: 0.3 });
    tone(at(b), { gain: 0.08, decay: 0.35, wet: 0.5, delay: 0.07 });
  },

  // ═══ 明亮 ═══════════════════════════════════════════════════════
  /** 一声钟：index 选音高，用于强调 / 完成。 */
  bell(index = 12, gain = 0.12) {
    bellTone(at(index), { gain });
  },

  /** 星光琶音：快速上行的五个高音。 */
  sparkle() {
    arp([10, 11, 12, 13, 15], 0.065, { gain: 0.07, decay: 0.9, wet: 0.9 });
  },

  /** 叮：数字落定 / 达成。短促的高音钟。 */
  ding() {
    bellTone(at(13), { gain: 0.1, decay: 1.4 });
    tone(at(10), { gain: 0.06, decay: 0.6, delay: 0.04 });
  },

  // ═══ 灵动 ═══════════════════════════════════════════════════════
  /** 气泡：音高上扬的短正弦，index 决定起点，连续触发像气泡串。 */
  bubble(index = 0) {
    if (!gate('bubble', 60)) return;
    const f = at(8 + (index % 5));
    tone(f, { gain: 0.08, attack: 0.006, decay: 0.2, wet: 0.5, glideTo: f * 1.7, partials: [] });
  },

  /**
   * 聊天气泡（仿即时通讯的常规提示音）：
   * - `out` 发送：一声干净上扬的「啵」+ 一缕轻微气流，短而利落；
   * - `in` 接收：两个音符下行的「嘟噜」，柔和略带空间感；
   * - `typing` 对方输入中：一颗很轻很高的点。
   */
  chat(kind: 'out' | 'in' | 'typing') {
    if (!gate(`chat-${kind}`, 90)) return;
    if (kind === 'out') {
      tone(at(7), { gain: 0.11, attack: 0.004, decay: 0.16, wet: 0.25, glideTo: at(7) * 1.55, partials: [[2, 0.1]] });
      noise({ from: 1800, to: 5200, q: 0.8, gain: 0.025, attack: 0.01, length: 0.11 });
    } else if (kind === 'in') {
      tone(at(10), { gain: 0.1, attack: 0.004, decay: 0.2, wet: 0.45, type: 'triangle', partials: [[2, 0.12]] });
      tone(at(8), { gain: 0.1, attack: 0.004, decay: 0.34, wet: 0.5, type: 'triangle', delay: 0.11, partials: [[2, 0.12]] });
    } else {
      tone(at(12), { gain: 0.035, attack: 0.002, decay: 0.07, wet: 0.2, partials: [] });
    }
  },

  /** 弹簧：音高先冲高再回落并带颤音，像手指弹一根橡皮筋。 */
  boing() {
    tone(at(8), { gain: 0.13, attack: 0.006, decay: 0.7, wet: 0.5, glideTo: at(6), vibrato: [14, 26], partials: [[2, 0.18]] });
  },

  /** 咕嘟：下行的液体气泡，`level`(0..1) 越满越低沉。 */
  glug(level = 0.5) {
    if (!gate('glug', 110)) return;
    const f = 520 - level * 300;
    tone(f, { gain: 0.1, attack: 0.008, decay: 0.26, wet: 0.35, glideTo: f * 0.45, partials: [] });
    tone(f * 1.5, { gain: 0.05, attack: 0.008, decay: 0.18, wet: 0.35, glideTo: f * 0.8, delay: 0.05, partials: [] });
  },

  /** 果冻抖动：带颤音的圆润低音。 */
  jelly() {
    tone(at(6), { gain: 0.12, attack: 0.01, decay: 0.6, wet: 0.4, glideTo: at(5), vibrato: [10, 18], partials: [[2, 0.1]] });
  },

  /** 啵：单颗气泡破裂。 */
  pop() {
    tone(660, { gain: 0.1, attack: 0.002, decay: 0.09, wet: 0.3, glideTo: 220, partials: [] });
  },

  // ═══ 组合场景 ═══════════════════════════════════════════════════
  /** 情绪卡选中：index 0..4（低落 → 愉快），音高随情绪，低落时带一声低音托底。 */
  mood(index: number) {
    const base = 4 + Math.max(0, Math.min(4, index)) * 1;
    tone(at(base), { gain: 0.16, decay: 1.6 });
    tone(at(base + 2), { gain: 0.1, decay: 1.8, delay: 0.09 });
    tone(at(base + 4), { gain: 0.06, decay: 2, delay: 0.19 });
    if (index <= 1) tone(at(1), { gain: 0.16, decay: 1.6, wet: 0.5 });
    if (index >= 3) landingAudio.sparkle();
  },

  /** 按钮 / 链接的确认点击。 */
  confirm() {
    arp([9, 11], 0.07, { gain: 0.09, decay: 0.7 });
  },

  /** 撕票：纤维摩擦噪声扫频 + 一声重击 + 钟声。 */
  tear() {
    noise({ from: 1400, to: 5200, q: 0.9, gain: 0.18, attack: 0.015, length: 0.36 });
    noise({ from: 700, to: 2400, q: 2, gain: 0.09, attack: 0.05, length: 0.24 });
    landingAudio.boom();
    bellTone(at(12), { gain: 0.12, delay: 0.32 });
    bellTone(at(14), { gain: 0.08, delay: 0.46 });
  },

  /** Process 切换步骤：一阵风 + 落定音。 */
  whoosh(step = 0) {
    noise({ from: 260, to: 2400, q: 0.7, gain: 0.1, attack: 0.18, length: 0.6, wet: 0.3 });
    tone(at(8 + (step % 4)), { gain: 0.1, decay: 1.2, delay: 0.34 });
  },

  /** 章节进入：`dark` 为进入深色段，给低鸣；浅色段只给一小口气。 */
  section(kind: 'light' | 'dark') {
    if (!gate('section', 900)) return;
    if (kind === 'dark') {
      landingAudio.drone(3.6);
      landingAudio.swell(1.8);
    } else {
      noise({ from: 500, to: 1800, q: 0.6, gain: 0.05, attack: 0.25, length: 0.7, wet: 0.5 });
    }
  },

  /** 数字滚动的一格：音高随进度 p(0..1) 上升。 */
  countTick(p: number) {
    if (!gate('count', 55)) return;
    tone(at(6 + p * 7), { gain: 0.05, attack: 0.002, decay: 0.1, wet: 0.3, type: 'triangle', partials: [] });
  },

  /** 数字落定。 */
  countDone() {
    landingAudio.ding();
  },

  /**
   * 长按蓄力：返回句柄，`set(p)` 随进度抬升音高与音量，`stop(done)` 收尾。
   * done=true 时给「重击 + 星光」，否则渐弱泄气。
   */
  charge() {
    const g = live();
    if (!g) return { set: () => {}, stop: () => {} };
    const { c, out, send } = g;
    const t = c.currentTime;
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.08, t + 0.15);
    env.connect(out);
    const w = c.createGain();
    w.gain.value = 0.4;
    env.connect(w);
    w.connect(send);
    const oscs = (['sine', 'triangle'] as OscillatorType[]).map((type, i) => {
      const o = c.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(i ? 220 : 110, t);
      o.connect(env);
      o.start(t);
      return o;
    });
    let stopped = false;
    return {
      set(p: number) {
        if (stopped) return;
        const now = c.currentTime;
        oscs[0].frequency.setTargetAtTime(110 * Math.pow(6, p), now, 0.05);
        oscs[1].frequency.setTargetAtTime(220 * Math.pow(6, p), now, 0.05);
        env.gain.setTargetAtTime(0.05 + p * 0.12, now, 0.05);
      },
      stop(done: boolean) {
        if (stopped) return;
        stopped = true;
        const now = c.currentTime;
        env.gain.cancelScheduledValues(now);
        env.gain.setTargetAtTime(0.0001, now, done ? 0.05 : 0.18);
        oscs.forEach((o) => {
          try {
            o.stop(now + 0.8);
          } catch {
            /* 已停止 */
          }
        });
        if (done) {
          landingAudio.boom();
          landingAudio.sparkle();
        } else {
          tone(at(5), { gain: 0.06, decay: 0.4, glideTo: at(2), wet: 0.3 });
        }
      },
    };
  },

  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};

/** React 侧订阅：返回当前是否开着声音。 */
export function useLandingSound() {
  const on = useSyncExternalStore(
    landingAudio.subscribe,
    () => enabled,
    () => false,
  );
  return {
    enabled: on,
    remembered,
    toggle: () => (enabled ? landingAudio.disable() : void landingAudio.enable()),
  };
}

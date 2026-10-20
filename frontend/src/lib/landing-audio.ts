import { useSyncExternalStore } from 'react';

/**
 * 落地页音效引擎 —— 纯 WebAudio 合成，**没有任何音频资源文件，也没有新依赖**。
 *
 * ## 设计纪律（改前先读）
 *
 * 1. **默认静音**：浏览器本就禁止未经交互的自动播放，更重要的是心理健康产品不该
 *    「突然出声」。只有用户点了顶栏的声音开关才会创建 `AudioContext`；偏好写进
 *    localStorage，但**刷新后仍保持关闭到下一次手势**（`enabled` 初值恒为 false，
 *    `remembered` 只用来在开关上提示「上次开着」）。
 * 2. **音色统一在一个调式里**：所有音高取自 C 大调五声音阶，任意叠加都不会不协和 ——
 *    情绪卡的和弦、悬停的 tick、呼吸铺底在一起永远是好听的。
 * 3. **音量克制**：master 0.5，单音 ≤ 0.18。这是陪伴型产品，不是游戏。
 * 4. **纯副作用，无 UI 状态**：React 侧只通过 `useLandingSound()` 订阅 `enabled`。
 */

const STORAGE_KEY = 'landing-sound';

/** C 大调五声音阶（C D E G A），跨两个八度。心情由低落到愉快 = 音高由低到高。 */
const PENTATONIC = [196.0, 220.0, 261.63, 329.63, 392.0, 440.0, 523.25, 659.25, 783.99];

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let reverbSend: GainNode | null = null;
let enabled = false;
let remembered = false;
let noiseBuffer: AudioBuffer | null = null;
const listeners = new Set<() => void>();

try {
  remembered = localStorage.getItem(STORAGE_KEY) === 'on';
} catch {
  /* 隐私模式 / 禁用存储：忽略 */
}

const emit = () => listeners.forEach((fn) => fn());

function ensureContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);

  // 廉价「房间感」：两条反馈延迟叠成短混响尾巴，让合成音不干巴
  reverbSend = ctx.createGain();
  reverbSend.gain.value = 0.35;
  const tails: Array<[number, number]> = [
    [0.113, 0.38],
    [0.187, 0.3],
  ];
  tails.forEach(([time, feedback]) => {
    const delay = ctx!.createDelay(1);
    delay.delayTime.value = time;
    const fb = ctx!.createGain();
    fb.gain.value = feedback;
    const damp = ctx!.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2400;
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
function live(): { c: AudioContext; out: GainNode; send: GainNode } | null {
  if (!enabled || !ctx || !master || !reverbSend) return null;
  if (ctx.state === 'suspended') void ctx.resume();
  return { c: ctx, out: master, send: reverbSend };
}

/** 一个带包络的正弦音（含一个八度泛音），可选送混响。 */
function tone(freq: number, { gain = 0.14, attack = 0.012, decay = 1.1, wet = 0.8, delay = 0 } = {}) {
  const g = live();
  if (!g) return;
  const { c, out, send } = g;
  const t = c.currentTime + delay;
  const env = c.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(gain, t + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  env.connect(out);
  const sendGain = c.createGain();
  sendGain.gain.value = wet;
  env.connect(sendGain);
  sendGain.connect(send);
  [
    { f: freq, a: 1, type: 'sine' as OscillatorType },
    { f: freq * 2, a: 0.22, type: 'sine' as OscillatorType },
    { f: freq * 3.01, a: 0.06, type: 'triangle' as OscillatorType },
  ].forEach(({ f, a, type }) => {
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.value = f;
    const level = c.createGain();
    level.gain.value = a;
    osc.connect(level);
    level.connect(env);
    osc.start(t);
    osc.stop(t + attack + decay + 0.05);
  });
}

/** 滤波噪声（撕纸 / 风声的基础）。 */
function noise({
  from,
  to,
  q = 1.2,
  gain = 0.1,
  attack = 0.02,
  length = 0.3,
  type = 'bandpass',
}: {
  from: number;
  to: number;
  q?: number;
  gain?: number;
  attack?: number;
  length?: number;
  type?: BiquadFilterType;
}) {
  const g = live();
  if (!g || !noiseBuffer) return;
  const { c, out } = g;
  const t = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer;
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
  // C3 + G3 + E4，各自轻微失谐，叠成一团「暖」的底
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
    // 开启确认音：一个上行小三度，告诉用户「声音在了」
    tone(PENTATONIC[2], { gain: 0.1, decay: 0.9 });
    tone(PENTATONIC[3], { gain: 0.1, decay: 1.1, delay: 0.11 });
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

  /** 情绪卡选中：index 0..4（低落 → 愉快），给一个五声音阶的双音，高低随情绪。 */
  mood(index: number) {
    const base = Math.max(0, Math.min(4, index));
    tone(PENTATONIC[base], { gain: 0.16, decay: 1.5 });
    tone(PENTATONIC[base + 2], { gain: 0.1, decay: 1.7, delay: 0.09 });
    tone(PENTATONIC[base + 4 > 8 ? 8 : base + 4], { gain: 0.06, decay: 1.9, delay: 0.19 });
  },

  /** 悬停：极轻的一声「嗒」，音高随 index 在音阶里游走，扫过一排卡片就是一小段旋律。 */
  tick(index = 0) {
    tone(PENTATONIC[3 + (index % 5)], { gain: 0.05, attack: 0.004, decay: 0.28, wet: 0.5 });
  },

  /** 按钮 / 链接的确认点击。 */
  confirm() {
    tone(PENTATONIC[4], { gain: 0.09, decay: 0.5 });
    tone(PENTATONIC[6], { gain: 0.07, decay: 0.7, delay: 0.07 });
  },

  /** 撕票：纤维摩擦的高频噪声扫频 + 一声钝响。 */
  tear() {
    noise({ from: 1400, to: 5200, q: 0.9, gain: 0.16, attack: 0.015, length: 0.34 });
    noise({ from: 700, to: 2400, q: 2, gain: 0.08, attack: 0.05, length: 0.22 });
    tone(PENTATONIC[1], { gain: 0.12, decay: 0.9, delay: 0.3 });
    tone(PENTATONIC[4], { gain: 0.1, decay: 1.4, delay: 0.38 });
  },

  /** Process 切换步骤：一阵从低到高的风，加一个落定的音。 */
  whoosh(step = 0) {
    noise({ from: 260, to: 2200, q: 0.7, gain: 0.09, attack: 0.18, length: 0.55, type: 'bandpass' });
    tone(PENTATONIC[2 + (step % 4)], { gain: 0.1, decay: 1.2, delay: 0.32 });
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

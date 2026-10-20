import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Moon } from 'lucide-react';
import { BellToggle } from '@/components/ui/bell-toggle';
import { HoldButton } from '@/components/ui/hold-button';
import { HoloCard } from '@/components/ui/holo-card';
import { JellyRadio, type JellyOption } from '@/components/ui/jelly-radio';
import { PeekRating } from '@/components/ui/peek-rating';
import { PulseHeart } from '@/components/ui/pulse-heart';
import { ScrollFloat } from '@/components/ui/scroll-float';
import { ShuffleText } from '@/components/ui/shuffle-text';
import { SloshGauge } from '@/components/ui/slosh-gauge';
import { SpringCheck } from '@/components/ui/spring-check';
import { landingAudio } from '@/lib/landing-audio';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { prefetchRoutes } from '@/lib/prefetch-routes';
import { FRAMER_MOTION } from '@/lib/motion-config';

/**
 * 落地页 · 「试一试」互动段（全页最「玩」的一屏）。
 *
 * 为什么新增它：产品的核心动作是「每天和自己打个招呼」，但前面几段都在**讲**。
 * 这一屏让访客**亲手做一遍**：晃一晃能量、给睡眠点几个月亮、选压力来源、勾几件小事、
 * 拨一个睡前提醒，最后「按住」收好今天 —— 右边那张全息卡实时反映你的选择。
 *
 * 每个控件对应一个 React Bits 组件，**也各自占一种音色**（调用方接，组件本身不发声）：
 * ┌ SloshGauge   液体晃荡   → 灵动 `glug`（越满越低沉）
 * ├ PeekRating   探头评分   → 灵动 `bubble` 划过 / 明亮 `bell` 选定
 * ├ JellyRadio   果冻单选   → 灵动 `jelly`
 * ├ SpringCheck  弹簧勾选   → 灵动 `pop` + 明亮 `ding`
 * ├ BellToggle   铃铛开关   → 明亮 `bell` 双响 / 短促 `toggle`
 * ├ PulseHeart   心跳       → 低沉 `thump`，每一拍一次
 * └ HoldButton   长按       → 绵长 `charge` 蓄力 → 低沉 `boom` + 明亮 `sparkle`
 *
 * 卡片内容都由 state 推出，没有任何真实数据被采集或上传 —— 这只是演示。
 */

const STRESS_OPTIONS: JellyOption[] = [
  { value: 'work', label: '工作学业' },
  { value: 'people', label: '人际关系' },
  { value: 'body', label: '身体状态' },
  { value: 'unknown', label: '说不上来' },
];
const STRESS_LABEL: Record<string, string> = {
  work: '工作学业',
  people: '人际关系',
  body: '身体状态',
  unknown: '说不上来',
};
const HABITS = ['喝了一杯水', '出门走了走', '把想法说出了口'];
const MOODS = [
  { emoji: '😞', word: '有点低落' },
  { emoji: '😕', word: '有些沉闷' },
  { emoji: '😌', word: '还算平稳' },
  { emoji: '🙂', word: '比较轻松' },
  { emoji: '😄', word: '相当愉快' },
];

const tile =
  'rounded-[var(--radius-lg)] border border-[color:var(--border-default)] bg-[color-mix(in_srgb,var(--palette-warm-surface)_75%,transparent)] p-5 backdrop-blur-sm';
const tileTitle = 'text-token-meta font-medium tracking-[0.12em] text-[color:var(--text-tertiary)]';

export function LandingLab() {
  const { prefersReducedMotion } = useMotionPreferences();
  const [energy, setEnergy] = useState(0.55);
  const [sleep, setSleep] = useState(3);
  const [stress, setStress] = useState('work');
  const [habits, setHabits] = useState<boolean[]>([true, false, false]);
  const [remind, setRemind] = useState(false);
  const [heart, setHeart] = useState(false);
  const [saved, setSaved] = useState(false);
  const chargeRef = useRef<ReturnType<typeof landingAudio.charge> | null>(null);

  // 心情由能量 + 睡眠推出（0..4），仅用于展示
  const mood = useMemo(() => {
    const score = energy * 0.6 + ((sleep - 1) / 4) * 0.4;
    return Math.min(4, Math.floor(score * 5));
  }, [energy, sleep]);
  const doneCount = habits.filter(Boolean).length;
  const today = useMemo(() => {
    const d = new Date();
    return `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
  }, []);

  const rise = (delay = 0) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 28 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.25 },
          transition: { duration: FRAMER_MOTION.duration.slow, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <section
      id="landing-lab"
      aria-labelledby="landing-lab-title"
      data-landing-section="light"
      className="relative mx-auto w-full max-w-6xl px-6 py-24 sm:px-10 sm:py-32"
    >
      <div className="text-center">
        <ShuffleText
          text="TRY IT · 试一试"
          className="text-token-meta font-medium tracking-[0.3em] text-[color:var(--severity-low-ink)]"
          onScramble={() => landingAudio.scramble()}
        />
        <h2
          id="landing-lab-title"
          className="mt-6 font-content text-token-display-hero font-normal leading-[1.3] text-[color:var(--text-primary)]"
        >
          <ScrollFloat onChar={(i) => landingAudio.key(i)}>一分钟，和自己打个招呼</ScrollFloat>
        </h2>
        <p className="text-token-body mx-auto mt-5 max-w-[30em] leading-[1.9] text-[color:var(--text-secondary)]">
          晃一晃、点一点、拨一拨 —— 右边的小卡会跟着你变。这只是演示，不会记录任何东西。
        </p>
      </div>

      <div className="mt-14 grid items-start gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        {/* 左：控件拼贴 */}
        <div className="grid gap-6 sm:grid-cols-2">
          <motion.div {...rise(0)} className={`${tile} flex items-center gap-5 sm:row-span-2`}>
            <div className="flex flex-col gap-3">
              <span className={tileTitle}>此刻的能量</span>
              <p className="text-token-meta leading-[1.7] text-[color:var(--text-secondary)]">
                拖动罐子里的液面，
                <br />
                越快晃得越凶。
              </p>
              <span className="font-content text-token-display-score tabular-nums text-[color:var(--text-primary)]">
                {Math.round(energy * 100)}
                <span className="text-token-meta text-[color:var(--text-tertiary)]">%</span>
              </span>
            </div>
            <SloshGauge
              value={energy}
              onChange={setEnergy}
              label="此刻的能量"
              onSlosh={(v) => landingAudio.glug(v)}
              className="h-[13.5rem] w-[9rem] shrink-0 text-[color:var(--accent-positive)]"
            />
          </motion.div>

          <motion.div {...rise(0.08)} className={tile}>
            <span className={tileTitle}>昨晚睡得如何</span>
            <PeekRating
              value={sleep}
              onChange={(v) => {
                setSleep(v);
                landingAudio.bell(8 + v, 0.1);
              }}
              onPeek={(i) => landingAudio.bubble(i)}
              icon={Moon}
              ariaLabel="昨晚的睡眠质量"
              className="mt-5 pt-3"
              activeClassName="fill-[color:var(--severity-low-ink)] text-[color:var(--severity-low-ink)]"
            />
          </motion.div>

          <motion.div {...rise(0.14)} className={tile}>
            <span className={tileTitle}>压力主要来自</span>
            <JellyRadio
              options={STRESS_OPTIONS}
              value={stress}
              onChange={setStress}
              onSelect={() => landingAudio.jelly()}
              ariaLabel="压力的主要来源"
              className="mt-4"
              optionClassName="text-[color:var(--text-secondary)] aria-checked:text-[color:var(--text-primary)]"
              indicatorClassName="bg-[color-mix(in_srgb,var(--accent-positive)_45%,transparent)]"
            />
          </motion.div>

          <motion.div {...rise(0.2)} className={tile}>
            <span className={tileTitle}>今天做到了</span>
            <div className="mt-3 flex flex-col">
              {HABITS.map((label, i) => (
                <SpringCheck
                  key={label}
                  label={label}
                  checked={habits[i]}
                  onChange={(v) => setHabits((prev) => prev.map((x, j) => (j === i ? v : x)))}
                  onToggle={(v) => {
                    landingAudio.pop();
                    if (v) landingAudio.ding();
                  }}
                />
              ))}
            </div>
          </motion.div>

          <motion.div {...rise(0.26)} className={`${tile} flex items-center justify-between gap-4`}>
            <div>
              <span className={tileTitle}>睡前提醒</span>
              <p className="mt-2 text-token-meta leading-[1.7] text-[color:var(--text-secondary)]">
                {remind ? '好，22:30 轻轻叫你。' : '想让它在睡前叫你一声吗？'}
              </p>
            </div>
            <BellToggle
              checked={remind}
              onChange={setRemind}
              label="睡前提醒"
              onToggle={(on) => {
                if (on) {
                  landingAudio.bell(12, 0.12);
                  landingAudio.bell(14, 0.08);
                } else {
                  landingAudio.toggle(false);
                }
              }}
            />
          </motion.div>
        </div>

        {/* 右：全息小卡 + 心跳 + 长按收好 */}
        <motion.div {...rise(0.12)} className="flex flex-col items-center gap-6 lg:sticky lg:top-24">
          <HoloCard
            onEnter={() => landingAudio.tick(2)}
            className="w-full max-w-[22rem] rounded-[var(--radius-xl)] border border-[color:var(--border-emphasis)] bg-[color:var(--palette-warm-surface)] p-7 shadow-soft"
          >
            <div className="flex items-center justify-between text-token-meta tracking-[0.14em] text-[color:var(--text-tertiary)]">
              <span>今日小卡</span>
              <span>{today}</span>
            </div>
            <div className="mt-6 flex items-center gap-4">
              <motion.span
                key={mood}
                initial={prefersReducedMotion ? false : { scale: 0.5, rotate: -14, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 380, damping: 14 }}
                className="text-token-display-score leading-none"
                role="img"
                aria-label={MOODS[mood].word}
              >
                {MOODS[mood].emoji}
              </motion.span>
              <div>
                <p className="font-content text-token-title-page text-[color:var(--text-primary)]">{MOODS[mood].word}</p>
                <p className="mt-1 text-token-meta text-[color:var(--text-tertiary)]">
                  能量 {Math.round(energy * 100)}% · 睡眠 {sleep}/5
                </p>
              </div>
            </div>
            <dl className="mt-6 space-y-2 border-t border-[color:var(--border-default)] pt-5 text-token-meta text-[color:var(--text-secondary)]">
              <div className="flex justify-between">
                <dt>压力来自</dt>
                <dd className="font-medium text-[color:var(--text-primary)]">{STRESS_LABEL[stress]}</dd>
              </div>
              <div className="flex justify-between">
                <dt>今天做到了</dt>
                <dd className="font-medium text-[color:var(--text-primary)]">{doneCount} / 3 件小事</dd>
              </div>
              <div className="flex justify-between">
                <dt>睡前提醒</dt>
                <dd className="font-medium text-[color:var(--text-primary)]">{remind ? '22:30' : '未开启'}</dd>
              </div>
            </dl>
          </HoloCard>

          <div className="flex w-full max-w-[22rem] items-center justify-between gap-4">
            <button
              type="button"
              data-sound="off"
              onClick={() => setHeart((v) => !v)}
              aria-pressed={heart}
              className="group inline-flex items-center gap-3 rounded-[var(--radius-pill)] border border-[color:var(--border-default)] px-4 py-2 text-token-meta text-[color:var(--text-secondary)] transition-colors hover:bg-[color:var(--surface-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--text-brand)_40%,transparent)]"
            >
              <PulseHeart
                active={heart}
                bpm={60}
                onBeat={() => landingAudio.thump(0.7)}
                iconClassName="h-6 w-6 text-[color:var(--severity-low-ink)]"
              />
              {heart ? '跟着它慢下来' : '听听心跳'}
            </button>
            <HoldButton
              holdMs={1200}
              doneLabel="已收好 ✓"
              ariaDescribedBy="landing-lab-hold-hint"
              className="rounded-[var(--radius-pill)] bg-[color:var(--text-primary)] px-6 py-3 text-token-button-md font-medium text-[color:var(--palette-warm-bg)]"
              fillClassName="bg-[color-mix(in_srgb,var(--accent-positive)_70%,transparent)]"
              onStart={() => {
                chargeRef.current = landingAudio.charge();
              }}
              onProgress={(p) => chargeRef.current?.set(p)}
              onCancel={() => {
                chargeRef.current?.stop(false);
                chargeRef.current = null;
              }}
              onComplete={() => {
                chargeRef.current?.stop(true);
                chargeRef.current = null;
                setSaved(true);
                prefetchRoutes(['chat']);
              }}
            >
              按住，收好今天
            </HoldButton>
          </div>
          <p id="landing-lab-hold-hint" className="text-center text-token-meta text-[color:var(--text-tertiary)]">
            {saved ? '今天的你，已被好好收起。' : '按住按钮约一秒（键盘：按住空格）。'}
          </p>
          {saved ? (
            <Link
              to="/chat"
              className="group inline-flex items-center gap-1.5 text-token-button-md font-medium text-[color:var(--text-brand)] underline-offset-4 hover:underline"
            >
              带着今天的小卡去聊聊
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={1.75} aria-hidden />
            </Link>
          ) : null}
        </motion.div>
      </div>
    </section>
  );
}

export default LandingLab;

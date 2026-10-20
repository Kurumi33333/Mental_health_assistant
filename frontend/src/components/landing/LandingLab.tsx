import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Moon } from "lucide-react";
import { BellToggle } from "@/components/ui/bell-toggle";
import { HoldButton } from "@/components/ui/hold-button";
import { HoloCard } from "@/components/ui/holo-card";
import { JellyRadio, type JellyOption } from "@/components/ui/jelly-radio";
import { PeekRating } from "@/components/ui/peek-rating";
import { PulseHeart } from "@/components/ui/pulse-heart";
import { ScrollFloat } from "@/components/ui/scroll-float";
import { ShuffleText } from "@/components/ui/shuffle-text";
import { SloshGauge } from "@/components/ui/slosh-gauge";
import { SpringCheck } from "@/components/ui/spring-check";
import { gsap, useGSAP } from "@/lib/landing-scroll";
import { landingAudio } from "@/lib/landing-audio";
import { useMotionPreferences } from "@/hooks/useMotionPreferences";
import { prefetchRoutes } from "@/lib/prefetch-routes";

/**
 * 落地页 · 「试一试」互动段（全页最「玩」的一屏）。
 *
 * 为什么新增它：产品的核心动作是「每天和自己打个招呼」，但前面几段都在**讲**。
 * 这一屏让访客**亲手做一遍**：晃一晃能量、给睡眠点几个月亮、选压力来源、勾几件小事、
 * 拨一个睡前提醒，最后「按住」收好今天 —— 右边那张全息卡实时反映你的选择。
 *
 * 版式（2026-10-20 再改）：便当格 —— 大小不一但整齐分区的卡片（散落在画布上的版本读起来太乱，已撤回）。
 * 入场由 GSAP 编排：滚到这一屏后，控件
 * 一个接一个落下（先左后右），每落一个响一声气泡（音高递增），而不是整块一起出现。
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
  { value: "work", label: "工作学业" },
  { value: "people", label: "人际关系" },
  { value: "body", label: "身体状态" },
  { value: "unknown", label: "说不上来" },
];
const STRESS_LABEL: Record<string, string> = {
  work: "工作学业",
  people: "人际关系",
  body: "身体状态",
  unknown: "说不上来",
};
const HABITS = ["喝了一杯水", "出门走了走", "把想法说出了口"];
const MOODS = [
  { emoji: "😞", word: "有点低落" },
  { emoji: "😕", word: "有些沉闷" },
  { emoji: "😌", word: "还算平稳" },
  { emoji: "🙂", word: "比较轻松" },
  { emoji: "😄", word: "相当愉快" },
];

/** 控件的图注：编号 + 名称，像编辑排版里的小标，不带任何容器 */
function Label({ no, children }: { no: string; children: string }) {
  return (
    <span className="flex items-baseline gap-2 text-token-meta font-medium tracking-[0.12em] text-[color:var(--text-tertiary)]">
      <span className="font-content text-[color:var(--severity-low-ink)]">
        {no}
      </span>
      {children}
    </span>
  );
}

export function LandingLab() {
  const { prefersReducedMotion } = useMotionPreferences();
  const sectionRef = useRef<HTMLElement>(null);
  const [energy, setEnergy] = useState(0.55);
  const [sleep, setSleep] = useState(3);
  const [stress, setStress] = useState("work");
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

  /**
   * 依次入场：滚到这一屏时，副标题先淡入，随后各控件按 DOM 顺序一个个落下，
   * 每落一个响一声气泡。初始隐藏来自 `gsap.from`（reduced-motion 下不执行 → 全部原样可见）。
   */
  useGSAP(
    () => {
      const root = sectionRef.current;
      if (!root || prefersReducedMotion) return;
      const items = gsap.utils.toArray<HTMLElement>(".lab-item", root);
      const lead = root.querySelector(".lab-lead");
      const canvas = root.querySelector(".lab-canvas");
      if (lead) {
        gsap.from(lead, {
          opacity: 0,
          y: 20,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: {
            trigger: lead,
            start: "top 90%",
            toggleActions: "play none none reverse",
          },
        });
      }
      if (canvas && items.length) {
        gsap.from(items, {
          opacity: 0,
          y: 40,
          scale: 0.94,
          duration: 1,
          ease: "back.out(1.5)",
          stagger: 0.16,
          scrollTrigger: {
            trigger: canvas,
            start: "top 75%",
            toggleActions: "play none none reverse",
            onEnter: () =>
              items.forEach((_, i) =>
                gsap.delayedCall(0.16 * i, () => landingAudio.bubble(i)),
              ),
          },
        });
      }
    },
    {
      scope: sectionRef,
      dependencies: [prefersReducedMotion],
      revertOnUpdate: true,
    },
  );

  return (
    <section
      ref={sectionRef}
      id="landing-lab"
      aria-labelledby="landing-lab-title"
      data-landing-section="light"
      className="relative mx-auto w-full max-w-6xl px-6 py-24 sm:px-10 sm:py-32"
    >
      <div className="max-w-[40rem]">
        <ShuffleText
          text="TRY IT · 试一试"
          className="text-token-meta font-medium tracking-[0.3em] text-[color:var(--severity-low-ink)]"
          onScramble={() => landingAudio.scramble()}
        />
        <h2
          id="landing-lab-title"
          className="mt-6 font-content text-token-display-hero font-normal leading-[1.3] text-[color:var(--text-primary)]"
        >
          <ScrollFloat onChar={(i) => landingAudio.key(i)}>
            一分钟，和自己打个招呼
          </ScrollFloat>
        </h2>
        <p className="lab-lead text-token-body mt-5 max-w-[30em] leading-[1.9] text-[color:var(--text-secondary)]">
          晃一晃、点一点、拨一拨 ——
          右边的小卡会跟着你变。这只是演示，不会记录任何东西。
        </p>
      </div>

      {/* 便当格：大小不一的卡片，整齐分区 */}
      <div className="lab-canvas mt-14 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:grid-rows-[auto_auto_auto]">
        {/* 01 能量：最大的一件，占左侧 */}
        <div className="lab-item flex flex-col rounded-[var(--radius-xl)] border border-[color:var(--border-default)] bg-[color-mix(in_srgb,var(--palette-warm-surface)_85%,transparent)] p-6 shadow-soft lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:justify-center">
          <div className="flex items-end gap-5">
            <div className="flex flex-col gap-3 pb-2">
              <Label no="01">此刻的能量</Label>
              <span className="font-content text-token-display-hero leading-none tabular-nums text-[color:var(--text-primary)]">
                {Math.round(energy * 100)}
                <span className="text-token-meta text-[color:var(--text-tertiary)]">
                  %
                </span>
              </span>
              <p className="text-token-meta leading-[1.7] text-[color:var(--text-secondary)]">
                拖动罐子里的液面，
                <br />
                越快晃得越凶。
              </p>
            </div>
            <SloshGauge
              value={energy}
              onChange={setEnergy}
              label="此刻的能量"
              onSlosh={(v) => landingAudio.glug(v)}
              className="h-[15rem] w-[8.5rem] shrink-0 text-[color:var(--accent-positive)]"
            />
          </div>
        </div>

        {/* 02 睡眠：悬在中上 */}
        <div className="lab-item lg:col-start-2 lg:row-start-1 flex flex-col rounded-[var(--radius-xl)] border border-[color:var(--border-default)] bg-[color-mix(in_srgb,var(--palette-warm-surface)_85%,transparent)] p-6 shadow-soft">
          <Label no="02">昨晚睡得如何</Label>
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
        </div>

        {/* 03 压力：往下、往左错开 */}
        <div className="lab-item lg:col-start-2 lg:row-start-2 flex flex-col rounded-[var(--radius-xl)] border border-[color:var(--border-default)] bg-[color-mix(in_srgb,var(--palette-warm-surface)_85%,transparent)] p-6 shadow-soft">
          <Label no="03">压力主要来自</Label>
          <JellyRadio
            options={STRESS_OPTIONS}
            value={stress}
            onChange={setStress}
            onSelect={() => landingAudio.jelly()}
            ariaLabel="压力的主要来源"
            className="mt-4"
            optionClassName="border border-[color:var(--border-default)] text-[color:var(--text-secondary)] aria-checked:border-transparent aria-checked:text-[color:var(--text-primary)]"
            indicatorClassName="bg-[color-mix(in_srgb,var(--accent-positive)_45%,transparent)]"
          />
        </div>

        {/* 04 睡前提醒：贴左下，一行 */}
        <div className="lab-item lg:col-start-1 lg:row-start-3 flex flex-col rounded-[var(--radius-xl)] border border-[color:var(--border-default)] bg-[color-mix(in_srgb,var(--palette-warm-surface)_85%,transparent)] p-6 shadow-soft">
          <Label no="04">睡前提醒</Label>
          <div className="mt-3 flex items-center gap-4">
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
            <p className="text-token-meta leading-[1.7] text-[color:var(--text-secondary)]">
              {remind ? "好，22:30 轻轻叫你。" : "想让它在睡前叫你一声吗？"}
            </p>
          </div>
        </div>

        {/* 05 小事：中下 */}
        <div className="lab-item lg:col-start-2 lg:row-start-3 flex flex-col rounded-[var(--radius-xl)] border border-[color:var(--border-default)] bg-[color-mix(in_srgb,var(--palette-warm-surface)_85%,transparent)] p-6 shadow-soft">
          <Label no="05">今天做到了</Label>
          <div className="mt-3 flex flex-col">
            {HABITS.map((label, i) => (
              <SpringCheck
                key={label}
                label={label}
                checked={habits[i]}
                onChange={(v) =>
                  setHabits((prev) => prev.map((x, j) => (j === i ? v : x)))
                }
                onToggle={(v) => {
                  landingAudio.pop();
                  if (v) landingAudio.ding();
                }}
              />
            ))}
          </div>
        </div>

        {/* 全息小卡：跟着左边的选择实时变化 */}
        <div className="lab-item flex flex-col items-center justify-center md:col-span-2 lg:col-span-1 lg:col-start-3 lg:row-span-2 lg:row-start-1">
          <HoloCard
            onEnter={() => landingAudio.tick(2)}
            className="w-full rounded-[var(--radius-xl)] border border-[color:var(--border-emphasis)] bg-[color:var(--palette-warm-surface)] p-7 shadow-soft"
          >
            <div className="flex items-center justify-between text-token-meta tracking-[0.14em] text-[color:var(--text-tertiary)]">
              <span>今日小卡</span>
              <span>{today}</span>
            </div>
            <div className="mt-6 flex items-center gap-4">
              <motion.span
                key={mood}
                initial={
                  prefersReducedMotion
                    ? false
                    : { scale: 0.5, rotate: -14, opacity: 0 }
                }
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 380, damping: 14 }}
                className="text-token-display-score leading-none"
                role="img"
                aria-label={MOODS[mood].word}
              >
                {MOODS[mood].emoji}
              </motion.span>
              <div>
                <p className="font-content text-token-title-page text-[color:var(--text-primary)]">
                  {MOODS[mood].word}
                </p>
                <p className="mt-1 text-token-meta text-[color:var(--text-tertiary)]">
                  能量 {Math.round(energy * 100)}% · 睡眠 {sleep}/5
                </p>
              </div>
            </div>
            <dl className="mt-6 space-y-2 border-t border-[color:var(--border-default)] pt-5 text-token-meta text-[color:var(--text-secondary)]">
              <div className="flex justify-between">
                <dt>压力来自</dt>
                <dd className="font-medium text-[color:var(--text-primary)]">
                  {STRESS_LABEL[stress]}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>今天做到了</dt>
                <dd className="font-medium text-[color:var(--text-primary)]">
                  {doneCount} / 3 件小事
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>睡前提醒</dt>
                <dd className="font-medium text-[color:var(--text-primary)]">
                  {remind ? "22:30" : "未开启"}
                </dd>
              </div>
            </dl>
          </HoloCard>
        </div>

        {/* 心跳 + 长按收好：卡片下方，同样直接放在画布上 */}
        <div className="lab-item lg:col-start-3 lg:row-start-3 flex flex-col rounded-[var(--radius-xl)] border border-[color:var(--border-default)] bg-[color-mix(in_srgb,var(--palette-warm-surface)_85%,transparent)] p-6 shadow-soft items-center justify-center gap-4">
          <div className="flex w-full flex-col items-center gap-4">
            <button
              type="button"
              data-sound="off"
              onClick={() => setHeart((v) => !v)}
              aria-pressed={heart}
              className="group inline-flex items-center gap-3 rounded-[var(--radius-pill)] px-3 py-2 text-token-meta text-[color:var(--text-secondary)] transition-colors hover:bg-[color:var(--surface-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--text-brand)_40%,transparent)]"
            >
              <PulseHeart
                active={heart}
                bpm={60}
                onBeat={() => landingAudio.thump(0.7)}
                iconClassName="h-7 w-7 text-[color:var(--severity-low-ink)]"
              />
              {heart ? "跟着它慢下来" : "听听心跳"}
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
                prefetchRoutes(["chat"]);
              }}
            >
              按住，收好今天
            </HoldButton>
          </div>
          <p
            id="landing-lab-hold-hint"
            className="text-center text-token-meta text-[color:var(--text-tertiary)]"
          >
            {saved
              ? "今天的你，已被好好收起。"
              : "按住按钮约一秒（键盘：按住空格）。"}
          </p>
          {saved ? (
            <Link
              to="/chat"
              className="group inline-flex items-center gap-1.5 text-token-button-md font-medium text-[color:var(--text-brand)] underline-offset-4 hover:underline"
            >
              带着今天的小卡去聊聊
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                strokeWidth={1.75}
                aria-hidden
              />
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export default LandingLab;

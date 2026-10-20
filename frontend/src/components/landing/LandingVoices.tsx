import { DriftWall } from '@/components/ui/drift-wall';
import { ScrollFloat } from '@/components/ui/scroll-float';
import { ShuffleText } from '@/components/ui/shuffle-text';
import { landingAudio } from '@/lib/landing-audio';

/**
 * 落地页 · 心声墙（Features 与深色收尾之间）。
 *
 * 一面缓慢漂移的句子墙 —— 全是**人们深夜里常对自己说的话**。
 * ⚠️ 这些是**示例心声**，不是真实用户评价；段落副标题明确写「也许你也这样想过」，
 * 不伪造「用户证言」。作用是让访客在这里找到「原来不只我一个」的共鸣，再进入收尾 CTA。
 *
 * 音效：悬停任一句 = **短促** `tick`（音高按序号游走，扫过一排是一小段旋律）。
 * 墙本身悬停会暂停，方便读完一句。
 */
const VOICES: string[][] = [
  ['今天好累，但说不上为什么', '我是不是想太多了', '没人注意到我撑得很辛苦', '明明什么都没做，却很疲惫', '我只是想被听完'],
  ['睡不着，脑子停不下来', '我不想让别人担心', '最近笑得有点用力', '我是不是不够坚强', '好像一直在追赶什么'],
  ['有些话我只敢对自己说', '我想慢一点，可以吗', '为什么开心也会觉得空', '今天，能不能先不努力', '我需要一个不评判我的地方'],
];

export function LandingVoices() {
  return (
    <section
      aria-labelledby="landing-voices-title"
      data-landing-section="light"
      className="relative w-full overflow-hidden py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-6 text-center sm:px-10">
        <ShuffleText
          text="NIGHT THOUGHTS · 深夜心声"
          className="text-token-meta font-medium tracking-[0.3em] text-[color:var(--severity-low-ink)]"
          charset="ABCDEFGHIJKLMNOPQRSTUVWXYZ"
          onScramble={() => landingAudio.scramble()}
        />
        <h2
          id="landing-voices-title"
          className="mt-6 font-content text-token-display-hero font-normal leading-[1.3] text-[color:var(--text-primary)]"
        >
          <ScrollFloat onChar={(i) => landingAudio.key(i + 2)}>也许，你也这样想过</ScrollFloat>
        </h2>
        <p className="text-token-body mx-auto mt-5 max-w-[28em] leading-[1.9] text-[color:var(--text-secondary)]">
          这些是人们常在深夜对自己说的话。说出来，就已经在往好的方向走了。
        </p>
      </div>

      <div className="relative mt-14 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
        <DriftWall
          rows={VOICES}
          baseSeconds={26}
          renderItem={(text, row, i) => (
            <span
              onPointerEnter={() => landingAudio.tick(row * 2 + i)}
              className="inline-block whitespace-nowrap rounded-[var(--radius-pill)] border border-[color:var(--border-default)] bg-[color-mix(in_srgb,var(--palette-warm-surface)_80%,transparent)] px-6 py-3.5 font-content text-token-body text-[color:var(--text-secondary)] backdrop-blur-sm transition-[color,border-color,transform] motion-duration-normal hover:-translate-y-0.5 hover:border-[color:var(--border-emphasis)] hover:text-[color:var(--text-primary)]"
            >
              {text}
            </span>
          )}
        />
      </div>
    </section>
  );
}

export default LandingVoices;

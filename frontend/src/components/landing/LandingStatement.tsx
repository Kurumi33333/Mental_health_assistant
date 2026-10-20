import { ScrollFloat } from '@/components/ui/scroll-float';
import { ShuffleText } from '@/components/ui/shuffle-text';
import { TrueFocus } from '@/components/ui/true-focus';
import { landingAudio } from '@/lib/landing-audio';

/**
 * 落地页 · 宣言段（Hero 与 Process 之间的「呼吸段」）。
 *
 * 作用：Hero 是信息密度最高的一屏，Process 是被钉住的长叙事 —— 中间需要一个
 * **只有一句话**的停顿，把「这是什么调性的产品」说清楚，再进入流程。
 *
 * 编排（全部为 React Bits 组件，音效各占一档）：
 * · 眉标 `ShuffleText`：字符乱码后依次落定 —— **短促**的电子点（`scramble`）；
 * · 主句 `ScrollFloat`：逐字从下方弹起 —— **短促**的木质敲击（`key`），音高随字序爬升；
 * · 三个词 `TrueFocus`：取景框在词间对焦 —— **明亮**的钟声（`bell`），每个词一个音高。
 */
const FOCUS_WORDS = ['不评判', '不催促', '按你的节奏来'];

export function LandingStatement() {
  return (
    <section
      aria-labelledby="landing-statement-title"
      data-landing-section="light"
      className="relative mx-auto flex min-h-[88dvh] w-full max-w-6xl flex-col items-center justify-center px-6 py-24 text-center sm:px-10"
    >
      <ShuffleText
        text="WHAT WE BELIEVE · 我们相信"
        className="text-token-meta font-medium tracking-[0.3em] text-[color:var(--severity-low-ink)]"
        charset="01<>/\\_-+*"
        onScramble={() => landingAudio.scramble()}
      />

      <h2
        id="landing-statement-title"
        className="mt-10 max-w-[14em] font-content text-token-display-hero font-normal leading-[1.4] text-[color:var(--text-primary)]"
      >
        <ScrollFloat as="span" className="block" onChar={(i) => landingAudio.key(i)}>
          这里没有标准答案，
        </ScrollFloat>
        <ScrollFloat as="span" className="block" start="top 84%" onChar={(i) => landingAudio.key(i + 4)}>
          只有你此刻的感受。
        </ScrollFloat>
      </h2>

      <TrueFocus
        words={FOCUS_WORDS}
        className="mt-14 font-content text-token-title-section text-[color:var(--text-secondary)]"
        wordClassName="font-medium"
        onFocusChange={(i) => landingAudio.bell(9 + i * 2, 0.09)}
      />
    </section>
  );
}

export default LandingStatement;

import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useInView } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { Strands } from '@/components/ui/strands';
import { LetterGlitch } from '@/components/ui/letter-glitch';
import { ScrollFloat } from '@/components/ui/scroll-float';
import { SplitFlapText } from '@/components/ui/split-flap-text';
import { EntrancePart, PageEntrance } from '@/components/common';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { prefetchRoutes } from '@/lib/prefetch-routes';
import { landingAudio } from '@/lib/landing-audio';

/**
 * 落地页 · 沉浸段落（全页唯一的深色「电影感」章节）。
 *
 * 位置：`LandingHero` / `LandingProcess` / `LandingFeatures` 之后，
 * 是页面从「暖纸」翻到「深墨」的唯一一次主题切换 —— 刻意的 Color Block，
 * 不是随机反色。整段 + 紧随其后的 `LandingFooter` 共用一个深色底。
 *
 * 设计要点（改前先读）：
 * 1. **深色底由 token 派生**，不写死 hex：`color-mix(品牌棕 12% + 墨黑 88%)`。
 *    正文用 `--palette-warm-bg` 系（暖纸色）反白，保证对比度。
 * 2. **`relative z-10` 是必须的**：页面级 `SplashCursor` 是 `fixed z-index:1` 且带
 *    `mix-blend-mode: multiply`，深色段若停留在默认层级会被它压暗。抬到 10 层，
 *    深色段就成了流体的「上方遮罩」，墨迹不会污染这一段。
 * 3. **Strands 是氛围层**：`absolute inset-0` + `pointer-events-none`，
 *    内容全部在 `relative z-10` 之上。它自带 reduced-motion 静态化与离屏暂停。
 * 4. **撕票入口已移到页面最末的 `LandingFooter`**：用户滚到底时票根就在眼前，
 *    不必再往回滚。本段只留「先做个情绪测评」（→ `/assessment`）。
 */

/** `count` 有值的指标进入视口后从 0 滚到目标值；`text` 为不可滚动的文案（如 24/7）。 */
const IMMERSIVE_STATS: { count?: number; text?: string; unit?: string; label: string }[] = [
  { count: 12, label: '专业心理量表' },
  { count: 5, unit: '分钟', label: '完成一次自评' },
  { text: '24/7', label: '随时都在' },
];

/** 进入视口才挂载 `AnimatedNumber`（它挂载即开始补间），先用终值占位避免布局抖动 */
function StatCount({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.8 });
  return (
    <span ref={ref} className="relative inline-block">
      <span className={inView ? 'invisible' : undefined}>{value}</span>
      {inView && (
        <span className="absolute inset-0">
          <AnimatedNumber
            value={value}
            onTick={(p) => landingAudio.countTick(p)}
            onDone={() => landingAudio.countDone()}
          />
        </span>
      )}
    </span>
  );
}

export function LandingImmersive() {
  const navigate = useNavigate();
  const { prefersReducedMotion } = useMotionPreferences();

  const warmAssessmentChunk = () => prefetchRoutes(['assessment']);

  return (
    <section
      aria-labelledby="landing-immersive-title"
      data-landing-section="dark"
      // ⚠️ 用 `w-screen` 而非 `w-full`：滚动条沟（`scrollbar-gutter: stable`）会占掉
      // 右侧 6px，而 `w-full` 只等于 body 内容宽 → 深色段右侧会露出一条白边（html
      // 默认画布色）。`w-screen` 让背景色铺满整个视口右边缘，同时不触发横向滚动。
      className="relative z-10 w-screen overflow-hidden"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--text-brand) 12%, var(--text-primary))',
      }}
    >
      {/* 字母矩阵底纹：压得很暗，只在边缘透出一点「数据在呼吸」的质感，中心被遮罩掉让给文案 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.22] [mask-image:radial-gradient(ellipse_at_70%_50%,black_10%,transparent_70%)]"
      >
        <LetterGlitch colors={['#2B4539', '#61B38A', '#D9B77C']} speedMs={90} />
      </div>
      {/* 氛围层：流动光带 */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <Strands
          colors={['#D9B77C', '#8FBF9F', '#EDE1D3']}
          count={4}
          speed={0.32}
          amplitude={1}
          waviness={1.2}
          thickness={0.62}
          glow={1.7}
          taper={1.5}
          spread={1.5}
          intensity={0.4}
          saturation={1.3}
          opacity={0.62}
          scale={1.9}
        />
      </div>

      {/* 压暗层：居中版式下让中心（文案所在）沉下去，把光留给四周 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 50%, color-mix(in srgb, var(--text-primary) 78%, transparent) 0%, color-mix(in srgb, var(--text-primary) 46%, transparent) 45%, transparent 80%)',
        }}
      />

      {/* 底部渐入页脚底色：消除氛围层压暗造成的接缝 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-48"
        style={{
          background:
            'linear-gradient(to bottom, transparent, color-mix(in srgb, var(--text-brand) 12%, var(--text-primary)))',
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 py-28 sm:px-10 sm:py-36">
        <div className="flex flex-col items-center">
          {/* ⚠️ `PageEntrance` / `EntrancePart` 内部渲染的是 `w-full` 的 div，
              不能直接当 flex 兄弟（会各自撑满宽度）。必须各自包一层定宽容器。 */}
          <div className="w-full min-w-0 text-center">
            <PageEntrance>
              <EntrancePart delay={0}>
                <h2
                  id="landing-immersive-title"
                  className="mx-auto max-w-[13em] text-token-display-hero font-content font-normal leading-[1.25] text-[color:var(--palette-warm-bg)]"
                >
                  <ScrollFloat as="span" className="block" onChar={(i) => landingAudio.key(i)}>
                    你不必独自
                  </ScrollFloat>
                  <ScrollFloat as="span" className="block" start="top 82%" onChar={(i) => landingAudio.key(i + 5)}>
                    扛着这一切。
                  </ScrollFloat>
                </h2>
              </EntrancePart>

              <EntrancePart delay={90}>
                <p className="text-token-body mx-auto mt-7 max-w-[26em] leading-[1.9] text-[color:color-mix(in_srgb,var(--palette-warm-bg)_70%,transparent)]">
                  它记得你说过的话，也看得见你走过的路。今晚想说点什么，就从这里开始。
                </p>
              </EntrancePart>

              <EntrancePart delay={180}>
                <dl className="mt-12 flex flex-wrap justify-center gap-x-16 gap-y-7 border-t border-[color:color-mix(in_srgb,var(--palette-warm-bg)_18%,transparent)] pt-8">
                  {IMMERSIVE_STATS.map((stat) => (
                    <div key={stat.label}>
                      <dd className="text-token-display-metric font-content font-medium leading-none tracking-[-0.02em] text-[color:var(--palette-warm-bg)] tabular-nums">
                        {stat.count !== undefined ? (
                          <StatCount value={stat.count} />
                        ) : (
                          <SplitFlapText
                            value={stat.text ?? ''}
                            charset="0123456789/"
                            tileClassName="bg-[color:color-mix(in_srgb,var(--palette-warm-bg)_10%,transparent)]"
                            onFlap={() => landingAudio.flap()}
                            onDone={() => landingAudio.countDone()}
                          />
                        )}
                        {stat.unit && (
                          <span className="ml-0.5 font-sans text-token-meta font-normal text-[color:color-mix(in_srgb,var(--palette-warm-bg)_62%,transparent)]">
                            {stat.unit}
                          </span>
                        )}
                      </dd>
                      <dt className="mt-2 text-token-meta tracking-[0.05em] text-[color:color-mix(in_srgb,var(--palette-warm-bg)_62%,transparent)]">
                        {stat.label}
                      </dt>
                    </div>
                  ))}
                </dl>
              </EntrancePart>

              <EntrancePart delay={270}>
                <a
                  href="/assessment"
                  onClick={(e) => {
                    e.preventDefault();
                    warmAssessmentChunk();
                    navigate('/assessment');
                  }}
                  className="group mt-11 inline-flex items-center justify-center gap-1.5 text-token-button-md font-medium text-[color:var(--palette-warm-active)] underline-offset-4 transition-[color,gap] motion-duration-normal motion-ease-out hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--palette-warm-active)]/50"
                >
                  先做个情绪测评
                  <ArrowRight
                    className={`h-4 w-4 ${prefersReducedMotion ? '' : 'group-hover:translate-x-1'}`}
                    strokeWidth={1.75}
                    aria-hidden
                  />
                </a>
              </EntrancePart>
            </PageEntrance>
          </div>

        </div>
      </div>
    </section>
  );
}

export default LandingImmersive;

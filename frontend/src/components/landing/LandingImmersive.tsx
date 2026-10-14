import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Strands } from '@/components/ui/strands';
import { TearTicket } from '@/components/ui/tear-ticket';
import { EntrancePart, PageEntrance } from '@/components/common';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { prefetchRoutes } from '@/lib/prefetch-routes';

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
 * 4. **CTA 只有一个意图**：本段的主动作是撕下 `TearTicket`（→ `/chat`），
 *    因此不再重复放「开始对话」按钮；次级入口是「先做个情绪测评」（→ `/assessment`）。
 */

const IMMERSIVE_STATS = [
  { value: '12', label: '专业心理量表' },
  { value: '5', unit: '分钟', label: '完成一次自评' },
  { value: '24/7', label: '随时都在' },
];

export function LandingImmersive() {
  const navigate = useNavigate();
  const { prefersReducedMotion } = useMotionPreferences();

  const startChat = () => {
    prefetchRoutes(['chat']);
    navigate('/chat');
  };

  const warmAssessmentChunk = () => prefetchRoutes(['assessment']);

  return (
    <section
      aria-labelledby="landing-immersive-title"
      // ⚠️ 用 `w-screen` 而非 `w-full`：滚动条沟（`scrollbar-gutter: stable`）会占掉
      // 右侧 6px，而 `w-full` 只等于 body 内容宽 → 深色段右侧会露出一条白边（html
      // 默认画布色）。`w-screen` 让背景色铺满整个视口右边缘，同时不触发横向滚动。
      className="relative z-10 w-screen overflow-hidden"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--text-brand) 12%, var(--text-primary))',
      }}
    >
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

      {/* 压暗层：光带最亮的区域正好落在文案上，这一层让文字一侧沉下去、
          只把光留给右侧，既保住正文对比度，也形成「从暗处望向光」的构图。
          ⚠️ 方向要跟着版式走：桌面是左右分栏（横向渐变），移动端上下堆叠（纵向渐变）。 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 lg:hidden"
        style={{
          background:
            'linear-gradient(180deg, color-mix(in srgb, var(--text-primary) 86%, transparent) 0%, color-mix(in srgb, var(--text-primary) 62%, transparent) 52%, transparent 78%)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 hidden lg:block"
        style={{
          background:
            'linear-gradient(90deg, color-mix(in srgb, var(--text-primary) 82%, transparent) 0%, color-mix(in srgb, var(--text-primary) 54%, transparent) 26%, transparent 58%)',
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 py-28 sm:px-10 sm:py-36">
        <div className="flex flex-col items-center gap-16 lg:flex-row lg:items-center lg:gap-14">
          {/* ⚠️ `PageEntrance` / `EntrancePart` 内部渲染的是 `w-full` 的 div，
              不能直接当 flex 兄弟（会各自撑满宽度）。必须各自包一层定宽容器。 */}
          <div className="w-full min-w-0 lg:flex-1">
            <PageEntrance>
              <EntrancePart delay={0}>
                <h2
                  id="landing-immersive-title"
                  className="max-w-[13em] text-token-display-hero font-content font-normal leading-[1.25] text-[color:var(--palette-warm-bg)]"
                >
                  你不必独自
                  <br />
                  扛着这一切。
                </h2>
              </EntrancePart>

              <EntrancePart delay={90}>
                <p className="text-token-body mt-7 max-w-[26em] leading-[1.9] text-[color:color-mix(in_srgb,var(--palette-warm-bg)_70%,transparent)]">
                  它记得你说过的话，也看得见你走过的路。今晚想说点什么，就从这里开始。
                </p>
              </EntrancePart>

              <EntrancePart delay={180}>
                <dl className="mt-12 flex flex-wrap gap-x-12 gap-y-7 border-t border-[color:color-mix(in_srgb,var(--palette-warm-bg)_18%,transparent)] pt-8">
                  {IMMERSIVE_STATS.map((stat) => (
                    <div key={stat.label}>
                      <dd className="text-token-display-metric font-content font-medium leading-none tracking-[-0.02em] text-[color:var(--palette-warm-bg)] tabular-nums">
                        {stat.value}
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
                  className="group mt-11 inline-flex items-center gap-1.5 text-token-button-md font-medium text-[color:var(--palette-warm-active)] underline-offset-4 transition-[color,gap] motion-duration-normal motion-ease-out hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--palette-warm-active)]/50"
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

          <div className="w-full lg:w-auto lg:flex-shrink-0">
            <EntrancePart delay={150}>
              <div className="flex flex-col items-center">
                <TearTicket
                  image="/landing/mood-hope.jpg"
                  imageAlt="窗光落在一片叶子上"
                  width={420}
                  height={240}
                  stubSize={132}
                  radius={16}
                  imageRadius={8}
                  holes={11}
                  holeSize={6}
                  roughness={0}
                  tearAngle={28}
                  stretch={28}
                  resistance={0.42}
                  rotate={3}
                  tiltMax={8}
                  parallax={7}
                  background="var(--palette-warm-surface)"
                  color="var(--text-primary)"
                  borderWidth={1}
                  ariaLabel="撕下票根，开始对话"
                  onTear={startChat}
                >
                  <div className="flex h-full flex-col justify-between p-5">
                    <span className="text-token-meta font-medium tracking-[0.16em] text-[color:var(--severity-low-ink)]">
                      入场券
                    </span>
                    <p className="text-token-title-card font-content leading-[1.4] text-[color:var(--text-primary)]">
                      开始你的
                      <br />
                      第一次对话
                    </p>
                  </div>
                </TearTicket>

                <p className="mt-4 max-w-[24ch] text-center text-token-meta leading-[1.7] text-[color:color-mix(in_srgb,var(--palette-warm-bg)_58%,transparent)]">
                  按住票根向右拖，撕下它就能进去。
                </p>
              </div>
            </EntrancePart>
          </div>
        </div>
      </div>
    </section>
  );
}

export default LandingImmersive;

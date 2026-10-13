/**
 * 等级分布条（数据分析页）
 *
 * 为什么需要它：
 * 后端一直在下发 `level_distribution`，但前端从未渲染过 —— 这正好是
 * 「统计卡撑高后下方一大片空白」的最佳填充物，而且它本身就是**真实有用的信息**
 * （各风险等级各占多少），不是为填而填。
 *
 * ⚠️ 上色必须用 `severity`（闭集枚举），**不能用 `level`**。
 * `level` 是各量表自定义文案（「低风险」/「无明显失眠」/「幸福感较低」…），
 * 属于开放集合，拿它查配色表必然落空 —— 这正是 2026-10-11 全站配色失效的成因。
 * 后端已同步把 `severity` 一起 GROUP BY 下发。
 */
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { GlassCard } from '@/components/common';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';
import { FRAMER_MOTION } from '@/lib/motion-config';
import { getSeverityTone } from '@/lib/assessment-constants';
import type { LevelDistribution } from '@/types/analytics';

interface LevelDistributionBarProps {
  data: LevelDistribution[];
  className?: string;
}

/** 未知 severity 的兜底配色：中性灰，绝不假装成某一档风险色。 */
const FALLBACK_TONE = '--border-emphasis';
const FALLBACK_INK = '--text-tertiary';

export function LevelDistributionBar({ data, className }: LevelDistributionBarProps) {
  const { allowTransformMotion } = useMotionPreferences();

  const total = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <GlassCard
      className={cn('group flex flex-col p-5', className)}
      contentClassName="flex flex-col p-0"
      hover={false}
    >
      <header className="flex items-baseline justify-between gap-3">
        <h3 className="text-token-title-card font-medium text-[color:var(--text-primary)]">
          等级分布
        </h3>
        <span className="text-token-meta text-[color:var(--text-tertiary)]">
          共 <AnimatedNumber value={total} /> 次测评
        </span>
      </header>

      {data.length === 0 ? (
        <p className="mt-3 text-token-body-sm text-[color:var(--text-tertiary)]">
          完成测评后，这里会显示各等级的占比分布。
        </p>
      ) : (
        <>
          {/* 堆叠条：每段宽度 = 该等级占比 */}
          <div className="mt-4 flex h-2.5 w-full gap-1" role="img" aria-label="各等级占比分布">
            {data.map((item, index) => {
              const tone = getSeverityTone(item.severity);
              const fill = `var(${tone?.tone ?? FALLBACK_TONE})`;
              return (
                <motion.div
                  key={`${item.level}-${index}`}
                  className="h-full rounded-[var(--radius-pill)]"
                  // ⚠️ `transformOrigin` 必须写在 style 里：framer-motion 会把
                  // transform 系列写成内联样式，用 Tailwind 的 `origin-left` 会被吃掉。
                  style={{
                    backgroundColor: fill,
                    transformOrigin: 'left center',
                    flexBasis: `${item.percentage}%`,
                  }}
                  initial={allowTransformMotion ? { scaleX: 0 } : false}
                  animate={{ scaleX: 1 }}
                  transition={{
                    duration: FRAMER_MOTION.duration.slow,
                    ease: FRAMER_MOTION.easing.gentle,
                    delay: allowTransformMotion ? index * 0.06 : 0,
                  }}
                />
              );
            })}
          </div>

          {/*
            明细行：每级一行「色点 + 等级名 + 占比条 + 次数 + 百分比」。
            堆叠条给的是「一眼看整体」，明细行给的是「每一级的确切数字」，
            两者互补而非重复。同时这几行让卡片高度与右侧热力图接近，
            避免出现一高一矮的突兀落差。
          */}
          <ul className="mt-4 flex flex-col gap-3">
            {data.map((item, index) => {
              const tone = getSeverityTone(item.severity);
              const fill = `var(${tone?.tone ?? FALLBACK_TONE})`;
              return (
                <li key={`${item.level}-detail-${index}`} className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className="h-2 w-2 flex-shrink-0 rounded-full"
                    style={{ backgroundColor: fill }}
                  />
                  <span className="w-24 flex-shrink-0 truncate text-token-body-sm text-[color:var(--text-secondary)]">
                    {item.level}
                  </span>
                  <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-[var(--radius-pill)] bg-[color:var(--surface-bg)]">
                    <span
                      className="block h-full rounded-[var(--radius-pill)]"
                      style={{ width: `${item.percentage}%`, backgroundColor: fill }}
                    />
                  </span>
                  <span
                    className="w-5 flex-shrink-0 text-right text-token-body-sm font-semibold tabular-nums"
                    style={{ color: `var(${tone?.ink ?? FALLBACK_INK})` }}
                  >
                    <AnimatedNumber value={item.count} />
                  </span>
                  <span className="w-11 flex-shrink-0 text-right text-token-meta tabular-nums text-[color:var(--text-tertiary)]">
                    {/* 后端 percentage 是 round(..., 1)，固定 1 位小数才能保持既有精度（且字宽稳定不抖） */}
                    <AnimatedNumber value={item.percentage} decimals={1} />%
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </GlassCard>
  );
}

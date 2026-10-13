import { type FC } from 'react';
import { motion } from 'framer-motion';
import { WelcomeSuggestionCard } from '@/components/chat/WelcomeSuggestionCard';
import { FlipWords } from '@/components/ui/flip-words';
import { FRAMER_MOTION } from '@/lib/motion-config';
import { useMotionPreferences } from '@/hooks/useMotionPreferences';

interface WelcomeScreenProps {
  suggestedQuestions: string[];
}

const FALLBACK_QUESTIONS = [
  '我最近感到有些焦虑，该怎么缓解？',
  '如何改善睡眠质量？',
  '工作压力很大，如何调节情绪？',
  '如何培养积极的心态？',
];

/**
 * 轮换问候语（`FlipWords`）。
 * 只换「邀请方式」，不换情绪倾向 —— 避免给用户任何暗示性措辞。
 */
const WELCOME_GREETINGS = [
  '今天，你感觉怎么样？',
  '此刻，你想聊些什么？',
  '最近，什么让你有点累？',
];

/**
 * 空对话欢迎屏。
 *
 * ⚠️ 2026-10-11 改造：原来的**圆形漂浮气泡**（`WelcomeBubbleItem` +
 * `useWelcomeBubblePhysics`）已整体替换为**建议卡片列表**。原因见
 * `WelcomeSuggestionCard.tsx` 顶部注释 —— 简言之：22px 字号塞进 150px 的圆里，
 * 一行只有 5 个汉字，长问题必然截断；放大到能装下又会在窄屏重叠。
 * 物理漂浮是好想法，但形状与内容不匹配。
 *
 * 顺带去掉的：`useReducedMotion`（framer-motion 自带）→ 统一改用项目的
 * `useMotionPreferences`，让 reduced-motion 只有一个判断出口。
 */
export const WelcomeScreen: FC<WelcomeScreenProps> = ({ suggestedQuestions }) => {
  const displayQuestions = (
    suggestedQuestions.length > 0 ? suggestedQuestions : FALLBACK_QUESTIONS
  ).slice(0, 4);
  const { prefersReducedMotion, allowStaggerMotion } = useMotionPreferences();

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: allowStaggerMotion ? 0.07 : 0,
        delayChildren: allowStaggerMotion ? 0.08 : 0,
      },
    },
  };

  const itemVariants = {
    hidden: prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: prefersReducedMotion
          ? FRAMER_MOTION.reducedMotion.duration
          : FRAMER_MOTION.entrance.fadeUp.transition.duration,
        ease: FRAMER_MOTION.entrance.fadeUp.transition.ease,
      },
    },
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-[var(--space-6)] px-6 py-8">
      <div className="text-center">
        <h2 className="text-center text-token-title-section font-content font-normal text-[color:var(--text-primary)]">
          <FlipWords words={WELCOME_GREETINGS} intervalMs={4600} />
        </h2>
        <p className="mx-auto mt-3 max-w-[24em] text-center text-token-body leading-[1.7] text-[color:var(--text-tertiary)]">
          你可以直接倾诉，或从下面的问题开始。我会陪你一起梳理当下的感受与压力来源。
        </p>
      </div>

      <motion.div
        variants={containerVariants}
        initial={prefersReducedMotion ? false : 'hidden'}
        animate={prefersReducedMotion ? undefined : 'visible'}
        className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2"
      >
        {displayQuestions.map((question, index) => (
          <motion.div key={`${question}-${index}`} variants={itemVariants} className="h-full">
            <WelcomeSuggestionCard question={question} index={index} />
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
};

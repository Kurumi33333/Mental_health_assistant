import { type FC } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { WelcomeBubbleItem } from '@/components/chat/WelcomeBubbleItem';
import { useWelcomeBubblePhysics } from '@/hooks/useWelcomeBubblePhysics';
import { CHAT_UX } from '@/lib/chat-ux-config';

interface WelcomeScreenProps {
  suggestedQuestions: string[];
}

const FALLBACK_QUESTIONS = [
  '我最近感到有些焦虑，该怎么缓解？',
  '如何改善睡眠质量？',
  '工作压力很大，如何调节情绪？',
  '如何培养积极的心态？',
];

export const WelcomeScreen: FC<WelcomeScreenProps> = ({ suggestedQuestions }) => {
  const displayQuestions = (suggestedQuestions.length > 0 ? suggestedQuestions : FALLBACK_QUESTIONS).slice(0, 4);
  const displayQuestionsKey = displayQuestions.join('\u0000');
  const prefersReducedMotion = useReducedMotion();
  const { playfieldRef, setBubbleNodeRef } = useWelcomeBubblePhysics({
    enabled: !prefersReducedMotion,
    questionsKey: displayQuestionsKey,
    physicsConfig: CHAT_UX.welcomeMotion.physics,
  });

  return (
    <motion.div
      variants={prefersReducedMotion ? undefined : CHAT_UX.welcomeMotion.container}
      initial={prefersReducedMotion ? false : 'hidden'}
      animate={prefersReducedMotion ? undefined : 'visible'}
      className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-[var(--space-6)] px-6 py-8"
    >
      <motion.div variants={prefersReducedMotion ? undefined : CHAT_UX.welcomeMotion.copy} className="text-center">
        <h2 className="text-[length:var(--font-size-chat-message)] text-center text-[color:var(--text-primary)] font-semibold">今天，你感觉怎么样？</h2>
        <p className="text-token-body mx-auto mt-2 max-w-[calc(var(--space-10)*8)] text-center leading-[1.6] text-[color:var(--text-tertiary)]">
          你可以直接倾诉，或从下面的问题开始。我会陪你一起梳理当下的感受与压力来源。
        </p>
      </motion.div>

      <motion.div variants={prefersReducedMotion ? undefined : CHAT_UX.welcomeMotion.board} className="w-full">
      {prefersReducedMotion ? (
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
          {displayQuestions.map((question, index) => {
            const radius = CHAT_UX.welcomeMotion.physics.bubbleRadiiPx[index] ?? CHAT_UX.welcomeMotion.physics.bubbleRadiiPx[0];
            return (
              <WelcomeBubbleItem key={`${question}-${index}`} question={question} index={index} radius={radius} animated={false} />
            );
          })}
        </div>
      ) : (
        <div
          ref={playfieldRef}
          className="relative w-full max-w-xl overflow-hidden rounded-[var(--radius-xl)] bg-[color:var(--bg-elevated)]/20"
          style={{
            height: CHAT_UX.welcomeMotion.physics.playfieldHeightPx,
          }}
        >
          {displayQuestions.map((question, index) => {
            const radius = CHAT_UX.welcomeMotion.physics.bubbleRadiiPx[index] ?? CHAT_UX.welcomeMotion.physics.bubbleRadiiPx[0];
            return (
              <WelcomeBubbleItem
                key={`${question}-${index}`}
                question={question}
                index={index}
                radius={radius}
                animated
                setBubbleNodeRef={setBubbleNodeRef}
              />
            );
          })}
        </div>
      )}
      </motion.div>
    </motion.div>
  );
};

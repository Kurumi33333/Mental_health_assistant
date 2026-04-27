import { type FC } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { WelcomeBubbleItem } from '@/components/chat/WelcomeBubbleItem';
import { useWelcomeBubblePhysics } from '@/hooks/useWelcomeBubblePhysics';
import { CHAT_UX } from '@/lib/chat-ux-config';
import { FRAMER_MOTION } from '@/lib/motion-config';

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
      <motion.div
        variants={prefersReducedMotion ? undefined : CHAT_UX.welcomeMotion.icon}
        initial={prefersReducedMotion ? FRAMER_MOTION.chat.welcome.initial : undefined}
        animate={prefersReducedMotion ? FRAMER_MOTION.chat.welcome.animate : undefined}
        transition={prefersReducedMotion ? FRAMER_MOTION.chat.welcome.transition : undefined}
        className="relative flex h-20 w-20 items-center justify-center rounded-full"
        style={{
          background: 'radial-gradient(circle at 30% 30%, hsl(var(--primary) / 0.35), hsl(var(--primary) / 0.15) 70%, transparent 100%)',
        }}
      >
        <svg viewBox="0 0 24 24" className="h-[calc(var(--space-10)-var(--space-1)/2)] w-[calc(var(--space-10)-var(--space-1)/2)]" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
          <path d="M12 20.5L10.5 19.1C6 15.1 3 12.4 3 8.9C3 6.3 5 4.5 7.4 4.5C8.8 4.5 10.2 5.1 11.1 6.2L12 7.2L12.9 6.2C13.8 5.1 15.2 4.5 16.6 4.5C19 4.5 21 6.3 21 8.9C21 12.4 18 15.1 13.5 19.1L12 20.5Z" fill="var(--brand-primary)" fillOpacity="0.25" />
          <path d="M7.8 12.1H10L11.4 9.5L13.1 14.2L14.4 11.8H16.4" stroke="var(--brand-primary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </motion.div>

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


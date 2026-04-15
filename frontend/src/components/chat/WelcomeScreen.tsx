import { type FC } from 'react';
import { motion } from 'framer-motion';
import { ThreadPrimitive } from '@assistant-ui/react';
import { AnimatedMount } from '@/components/ui/AnimatedMount';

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

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-[var(--space-6)] px-6 py-8">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex h-20 w-20 items-center justify-center rounded-full"
        style={{
          background: 'radial-gradient(circle at 30% 30%, rgba(20,184,166,0.35), rgba(13,148,136,0.15) 70%, transparent 100%)',
        }}
      >
        <svg viewBox="0 0 24 24" width="38" height="38" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
          <path d="M12 20.5L10.5 19.1C6 15.1 3 12.4 3 8.9C3 6.3 5 4.5 7.4 4.5C8.8 4.5 10.2 5.1 11.1 6.2L12 7.2L12.9 6.2C13.8 5.1 15.2 4.5 16.6 4.5C19 4.5 21 6.3 21 8.9C21 12.4 18 15.1 13.5 19.1L12 20.5Z" fill="var(--brand-primary)" fillOpacity="0.25" />
          <path d="M7.8 12.1H10L11.4 9.5L13.1 14.2L14.4 11.8H16.4" stroke="var(--brand-primary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </motion.div>

      <div className="text-center">
        <h2 className="text-center text-[color:var(--text-primary)] text-2xl font-semibold">今天，你感觉怎么样？</h2>
        <p className="mx-auto mt-2 max-w-[320px] text-center text-sm leading-[1.6] text-[color:var(--text-muted)]">
          你可以直接倾诉，或从下面的问题开始。我会陪你一起梳理当下的感受与压力来源。
        </p>
      </div>

      <div className="w-full space-y-2">
        {displayQuestions.map((question, index) => (
          <AnimatedMount key={`${question}-${index}`} delay={index * 80}>
            <ThreadPrimitive.Suggestion prompt={question} autoSend asChild>
              <button
                type="button"
                className="focus-ring-soft chat-message-text w-full rounded-[var(--radius-md)] border px-4 py-3 text-left transition-[border-color,background-color,box-shadow] duration-200 focus:outline-none focus:ring-2 focus:ring-ring/40 focus:ring-offset-2 focus:ring-offset-background"
                style={{
                  background: 'var(--bg-elevated)',
                  borderColor: 'var(--border-default)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--brand-primary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-default)';
                }}
              >
                {question}
              </button>
            </ThreadPrimitive.Suggestion>
          </AnimatedMount>
        ))}
      </div>
    </div>
  );
};

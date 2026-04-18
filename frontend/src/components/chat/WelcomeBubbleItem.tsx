import { type FC } from 'react';
import { motion } from 'framer-motion';
import { ThreadPrimitive } from '@assistant-ui/react';
import { Button } from '@/components/ui/button';
import { CHAT_UX } from '@/lib/chat-ux-config';

interface WelcomeBubbleItemProps {
  question: string;
  index: number;
  radius: number;
  animated: boolean;
  setBubbleNodeRef?: (index: number, node: HTMLDivElement | null) => void;
}

const BUBBLE_TEXT_CLAMP_STYLE = {
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical' as const,
  WebkitLineClamp: 3,
  overflow: 'hidden',
};

export const WelcomeBubbleItem: FC<WelcomeBubbleItemProps> = ({
  question,
  index,
  radius,
  animated,
  setBubbleNodeRef,
}) => {
  const diameter = radius * 2;
  const breathingScale = [...CHAT_UX.welcomeMotion.bubbleBreathing.scale];
  const breathingOpacity = [...CHAT_UX.welcomeMotion.bubbleBreathing.opacity];
  const highlightOpacity = [...CHAT_UX.welcomeMotion.bubbleBreathing.highlightOpacity];
  const bubbleClassName =
    'chat-message-text glass-surface relative inline-flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-[hsl(var(--primary)/0.28)] px-4 text-center font-normal leading-snug text-[color:var(--text-primary)] shadow-[var(--glass-shadow-unified-interactive)] transition-[border-color,background-color,box-shadow,transform] motion-duration-fast hover:border-[hsl(var(--primary)/0.45)] hover:bg-[var(--interactive-hover-bg-soft)] hover:shadow-[var(--glass-shadow-unified-interactive)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--background)]';
  const bubbleBackgroundStyle = {
    background:
      'radial-gradient(circle at 26% 22%, hsl(var(--background) / 0.88), hsl(var(--bg-elevated) / 0.58) 52%, hsl(var(--primary) / 0.2) 100%)',
  };

  if (!animated) {
    return (
      <div className="mx-auto w-full" style={{ maxWidth: diameter }}>
        <ThreadPrimitive.Suggestion prompt={question} autoSend asChild>
          <Button type="button" variant="outline" className={`${bubbleClassName} aspect-square h-auto`} style={bubbleBackgroundStyle}>
            <span className="pointer-events-none absolute inset-[9%] rounded-full bg-[radial-gradient(circle_at_24%_20%,hsl(var(--background)/0.74)_0%,hsl(var(--background)/0)_55%)]" />
            <span className="pointer-events-none absolute inset-[11%] rounded-full border border-[hsl(var(--background)/0.45)]" />
            <span className="text-token-chat-bubble relative z-[1] px-1 text-balance" style={BUBBLE_TEXT_CLAMP_STYLE}>
              {question}
            </span>
          </Button>
        </ThreadPrimitive.Suggestion>
      </div>
    );
  }

  return (
    <motion.div
      ref={(node) => {
        setBubbleNodeRef?.(index, node);
      }}
      className="absolute left-0 top-0"
      style={{
        width: diameter,
        height: diameter,
        willChange: 'transform, opacity',
      }}
      animate={{
        scale: breathingScale,
        opacity: breathingOpacity,
      }}
      transition={{
        duration: CHAT_UX.welcomeMotion.bubbleBreathing.durationSeconds,
        ease: CHAT_UX.mountMotion.ease,
        repeat: Infinity,
        repeatType: 'mirror',
        delay: index * CHAT_UX.welcomeMotion.bubble.loopDelayStepSeconds,
      }}
    >
      <ThreadPrimitive.Suggestion prompt={question} autoSend asChild>
        <Button type="button" variant="outline" className={bubbleClassName} style={bubbleBackgroundStyle}>
          <motion.span
            className="pointer-events-none absolute inset-[9%] rounded-full bg-[radial-gradient(circle_at_24%_20%,hsl(var(--background)/0.74)_0%,hsl(var(--background)/0)_55%)]"
            animate={{ opacity: highlightOpacity }}
            transition={{
              duration: CHAT_UX.welcomeMotion.bubbleBreathing.durationSeconds,
              ease: CHAT_UX.mountMotion.ease,
              repeat: Infinity,
              repeatType: 'mirror',
              delay: index * CHAT_UX.welcomeMotion.bubble.loopDelayStepSeconds,
            }}
          />
          <span className="pointer-events-none absolute inset-[11%] rounded-full border border-[hsl(var(--background)/0.45)]" />
          <span className="text-token-chat-bubble relative z-[1] px-1 text-balance" style={BUBBLE_TEXT_CLAMP_STYLE}>
            {question}
          </span>
        </Button>
      </ThreadPrimitive.Suggestion>
    </motion.div>
  );
};

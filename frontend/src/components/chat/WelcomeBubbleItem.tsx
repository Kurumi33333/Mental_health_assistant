import { type FC } from 'react';
import { ThreadPrimitive } from '@assistant-ui/react';
import { useGlassCardSpotlight } from '@/hooks/useGlassCardSpotlight';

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
  const { handlePointerMove, handlePointerLeave } = useGlassCardSpotlight({ disabled: !animated });
  const bubbleClassName =
    'focus-ring-soft chat-message-text glass-card glass-card-spotlight glass-shadow-interactive glass-no-border relative inline-flex h-full w-full cursor-pointer items-center justify-center overflow-hidden rounded-full px-4 text-center font-normal leading-snug text-[color:var(--text-primary)] transition-[border-color,background-color,box-shadow,transform] motion-duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--background)]';

  if (!animated) {
    return (
      <div className="mx-auto w-full" style={{ maxWidth: diameter }}>
        <ThreadPrimitive.Suggestion prompt={question} autoSend asChild>
          <button
            type="button"
            className={`${bubbleClassName} aspect-square h-auto`}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
          >
            <span className="text-token-chat-bubble relative z-[1] px-1 text-balance" style={BUBBLE_TEXT_CLAMP_STYLE}>
              {question}
            </span>
          </button>
        </ThreadPrimitive.Suggestion>
      </div>
    );
  }

  return (
    <div
      ref={(node) => {
        setBubbleNodeRef?.(index, node);
      }}
      className="absolute left-0 top-0"
      style={{
        width: diameter,
        height: diameter,
        willChange: 'left, top',
      }}
    >
      <ThreadPrimitive.Suggestion prompt={question} autoSend asChild>
        <button
          type="button"
          className={bubbleClassName}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        >
          <span className="text-token-chat-bubble relative z-[1] px-1 text-balance" style={BUBBLE_TEXT_CLAMP_STYLE}>
            {question}
          </span>
        </button>
      </ThreadPrimitive.Suggestion>
    </div>
  );
};

import { type FC } from 'react';
import { ActionBarPrimitive, AuiIf, MessagePrimitive, useMessage } from '@assistant-ui/react';
import { Check, Copy, RefreshCw, ThumbsDown, ThumbsUp } from 'lucide-react';
import { toast } from 'sonner';
import { Prose } from '@/components/ui/Typography';
import ThinkingIndicator from '@/components/chat/ThinkingIndicator';
import { cn } from '@/lib/utils';
import styles from './MessageBubble.module.css';

export interface MessageBubbleProps {
  role: 'user' | 'assistant';
  className?: string;
}

type CrisisLevel = 'high' | 'medium' | 'low' | null;

const showActionToast = (message: string) => {
  toast.message(message, { duration: 2200 });
};

const resolveCrisisLevel = (input: unknown): CrisisLevel => {
  if (!input || typeof input !== 'object') return null;
  const custom = input as Record<string, unknown>;
  const level = custom.crisis_level;
  if (typeof level !== 'string') return null;

  const normalized = level.toLowerCase();
  if (normalized === 'high' || normalized === 'medium' || normalized === 'low') {
    return normalized;
  }

  return null;
};

const AssistantThinkingInline: FC<{ status?: { type: string } }> = ({ status }) =>
  status?.type === 'running' ? <ThinkingIndicator /> : null;

const ACTION_BAR_ROOT_CLASS_NAME = cn(
  'z-30 flex gap-0.5',
  styles.actionBar,
);

const ACTION_BAR_BUTTON_CLASS_NAME = cn(
  'flex size-8 items-center justify-center rounded-lg text-muted-foreground',
  'hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40',
);

const FEEDBACK_POSITIVE_BUTTON_CLASS_NAME = cn(
  ACTION_BAR_BUTTON_CLASS_NAME,
  'data-[submitted]:text-[color:var(--severity-low)]',
);

const FEEDBACK_NEGATIVE_BUTTON_CLASS_NAME = cn(
  ACTION_BAR_BUTTON_CLASS_NAME,
  'data-[submitted]:text-destructive',
);

const MessageBubble: FC<MessageBubbleProps> = ({ role, className }) => {
  const isLast = useMessage((state) => state.isLast);
  const messageStatus = useMessage((state) => state.status?.type);
  const messagePartCount = useMessage((state) => state.content.length);
  const metadataCustom = useMessage((state) => state.metadata?.custom);

  const crisisLevel = resolveCrisisLevel(metadataCustom);
  const isAssistant = role === 'assistant';
  const isStreaming = isAssistant && messageStatus === 'running';
  const hasRenderedAssistantContent = isAssistant && messagePartCount > 0;

  const rowClassName = [
    styles.row,
    isAssistant ? styles.assistantRow : styles.userRow,
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  const bubbleClassName = [
    styles.bubble,
    'group',
    styles.actionBarScope,
    isAssistant ? styles.assistantBubble : styles.userBubble,
    crisisLevel === 'high' ? styles.crisisHigh : '',
    crisisLevel === 'medium' ? styles.crisisMedium : '',
  ]
    .filter(Boolean)
    .join(' ');

  const contentColClassName = [
    styles.contentCol,
    isAssistant ? 'group' : '',
    isAssistant ? styles.actionBarScope : '',
    isAssistant ? styles.assistantContentCol : styles.userContentCol,
  ].join(' ');
  return (
    <MessagePrimitive.Root className={rowClassName}>
      <div className={contentColClassName}>
        {isAssistant ? (
          <div className="relative flex w-full min-w-0 flex-col items-start">
            <div className={bubbleClassName}>
              <MessagePrimitive.Content
                components={{
                  Text: ({ text }) => (
                    <Prose
                      markdown={text}
                      className="chat-message-text chat-markdown text-[color:var(--text-primary)]"
                    />
                  ),
                  Empty: AssistantThinkingInline,
                }}
              />

              {isStreaming && isLast && hasRenderedAssistantContent ? (
                <span className={styles.streamingCursor} aria-hidden>
                  |
                </span>
              ) : null}
            </div>

          </div>
        ) : (
          <div className={bubbleClassName}>
            <div className={`${styles.userText} chat-message-text`}>
              <MessagePrimitive.Content />
            </div>

            {isStreaming && isLast && hasRenderedAssistantContent ? (
              <span className={styles.streamingCursor} aria-hidden>
                |
              </span>
            ) : null}

            <ActionBarPrimitive.Root
              hideWhenRunning
              className={cn('absolute right-2 top-2', ACTION_BAR_ROOT_CLASS_NAME)}
            >
              <ActionBarPrimitive.Copy
                copiedDuration={2200}
                aria-label="复制消息"
                className={cn(ACTION_BAR_BUTTON_CLASS_NAME, 'group/copy')}
                onClick={() => showActionToast('已复制消息')}
              >
                <Copy size={14} className="group-data-[copied]/copy:hidden" />
                <Check size={14} className="hidden group-data-[copied]/copy:block" />
              </ActionBarPrimitive.Copy>
            </ActionBarPrimitive.Root>
          </div>
        )}

        {isAssistant ? (
          <ActionBarPrimitive.Root
            hideWhenRunning
            className={cn('absolute left-0 top-full', ACTION_BAR_ROOT_CLASS_NAME)}
          >
            <ActionBarPrimitive.Copy
              copiedDuration={2200}
              aria-label="复制消息"
              className={cn(ACTION_BAR_BUTTON_CLASS_NAME, 'group/copy')}
              onClick={() => showActionToast('已复制消息')}
            >
              <Copy size={14} className="group-data-[copied]/copy:hidden" />
              <Check size={14} className="hidden group-data-[copied]/copy:block" />
            </ActionBarPrimitive.Copy>

            <AuiIf condition={(s) => !s.thread.isRunning}>
              <>
                <ActionBarPrimitive.Reload
                  aria-label="重新生成"
                  className={ACTION_BAR_BUTTON_CLASS_NAME}
                  onClick={() => showActionToast('正在重新生成回答...')}
                >
                  <RefreshCw size={14} />
                </ActionBarPrimitive.Reload>

                <ActionBarPrimitive.FeedbackPositive
                  aria-label="有帮助"
                  className={FEEDBACK_POSITIVE_BUTTON_CLASS_NAME}
                  onClick={() => showActionToast('已收到你的正向反馈')}
                >
                  <ThumbsUp size={14} />
                </ActionBarPrimitive.FeedbackPositive>

                <ActionBarPrimitive.FeedbackNegative
                  aria-label="需要改进"
                  className={FEEDBACK_NEGATIVE_BUTTON_CLASS_NAME}
                  onClick={() => showActionToast('感谢反馈，我会继续优化回答')}
                >
                  <ThumbsDown size={14} />
                </ActionBarPrimitive.FeedbackNegative>
              </>
            </AuiIf>
          </ActionBarPrimitive.Root>
        ) : null}
      </div>
    </MessagePrimitive.Root>
  );
};

export const UserMessageBubble: FC = () => <MessageBubble role="user" />;

export const AssistantMessageBubble: FC = () => <MessageBubble role="assistant" />;

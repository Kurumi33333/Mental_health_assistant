import { type FC } from 'react';
import { ActionBarPrimitive, AuiIf, MessagePrimitive, useMessage } from '@assistant-ui/react';
import { Copy, RefreshCw, ThumbsDown, ThumbsUp } from 'lucide-react';
import { toast } from 'sonner';
import { MessageTime, Prose } from '@/components/ui/Typography';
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

const AssistantThinkingInline: FC<{ status?: { type: string } }> = ({ status }) => {
  if (status?.type !== 'running') return null;
  return <div className="text-xs text-muted-foreground/70">思考中...</div>;
};

const MessageBubble: FC<MessageBubbleProps> = ({ role, className }) => {
  const createdAt = useMessage((state) => state.createdAt);
  const isLast = useMessage((state) => state.isLast);
  const messageStatus = useMessage((state) => state.status?.type);
  const metadataCustom = useMessage((state) => state.metadata?.custom);

  const crisisLevel = resolveCrisisLevel(metadataCustom);
  const isAssistant = role === 'assistant';
  const isStreaming = isAssistant && messageStatus === 'running';
  const timeValue = createdAt instanceof Date ? createdAt.toISOString() : new Date().toISOString();

  const rowClassName = [
    styles.row,
    isAssistant ? styles.assistantRow : styles.userRow,
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  const bubbleClassName = [
    styles.bubble,
    isAssistant ? styles.assistantBubble : styles.userBubble,
    crisisLevel === 'high' ? styles.crisisHigh : '',
    crisisLevel === 'medium' ? styles.crisisMedium : '',
  ]
    .filter(Boolean)
    .join(' ');

  const contentColClassName = [
    styles.contentCol,
    isAssistant ? styles.assistantContentCol : styles.userContentCol,
  ].join(' ');

  return (
    <MessagePrimitive.Root className={rowClassName}>
      {isAssistant ? (
        <span className={styles.assistantIcon} aria-hidden>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 21.2L10.7 20C5.5 15.3 2 12.1 2 8.2C2 5.1 4.4 3 7.4 3C9.1 3 10.8 3.8 12 5.2C13.2 3.8 14.9 3 16.6 3C19.6 3 22 5.1 22 8.2C22 12.1 18.5 15.3 13.3 20L12 21.2Z" fill="currentColor" fillOpacity="0.22" />
            <path d="M8.4 12.3H10.5L11.7 9.6L13.4 14.5L14.7 11.9H16.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      ) : null}

      <div className={contentColClassName}>
        <div className={bubbleClassName}>
          {isAssistant ? (
            <MessagePrimitive.Content
              components={{
                Text: ({ text }) => (
                  <Prose
                    markdown={text}
                    className="text-[color:var(--msg-ai-text)]"
                  />
                ),
                Empty: AssistantThinkingInline,
              }}
            />
          ) : (
            <div className={styles.userText}>
              <MessagePrimitive.Content />
            </div>
          )}

          {isStreaming && isLast ? (
            <span className={styles.streamingCursor} aria-hidden>
              |
            </span>
          ) : null}

          <AuiIf condition={(s) => !s.thread.isRunning}>
            <ActionBarPrimitive.Root className={styles.actions}>
              <ActionBarPrimitive.Copy asChild>
                <button
                  className={styles.actionBtn}
                  title="复制消息"
                  onClick={() => showActionToast('已复制消息')}
                >
                  <Copy size={12} />
                </button>
              </ActionBarPrimitive.Copy>

              {isAssistant ? (
                <>
                  <button
                    type="button"
                    className={styles.actionBtn}
                    title="重新生成"
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('chat:regenerate-last-assistant'));
                      showActionToast('正在重新生成回答...');
                    }}
                  >
                    <RefreshCw size={12} />
                  </button>

                  <ActionBarPrimitive.FeedbackPositive asChild>
                    <button
                      className={styles.actionBtn}
                      title="有帮助"
                      onClick={() => showActionToast('已收到你的正向反馈')}
                    >
                      <ThumbsUp size={12} />
                    </button>
                  </ActionBarPrimitive.FeedbackPositive>

                  <ActionBarPrimitive.FeedbackNegative asChild>
                    <button
                      className={styles.actionBtn}
                      title="需要改进"
                      onClick={() => showActionToast('感谢反馈，我会继续优化回答')}
                    >
                      <ThumbsDown size={12} />
                    </button>
                  </ActionBarPrimitive.FeedbackNegative>
                </>
              ) : null}
            </ActionBarPrimitive.Root>
          </AuiIf>
        </div>

        <div className={styles.metaRow}>
          <MessageTime time={timeValue} className={styles.time} />
        </div>
      </div>

      {isAssistant ? null : (
        <span className={styles.avatar} aria-label="用户头像">
          U
        </span>
      )}
    </MessagePrimitive.Root>
  );
};

export const UserMessageBubble: FC = () => <MessageBubble role="user" />;

export const AssistantMessageBubble: FC = () => <MessageBubble role="assistant" />;

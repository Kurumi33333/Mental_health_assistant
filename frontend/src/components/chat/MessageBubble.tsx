import { type FC } from 'react';
import { ActionBarPrimitive, AuiIf, MessagePrimitive, useMessage } from '@assistant-ui/react';
import { Copy, RefreshCw, ThumbsDown, ThumbsUp } from 'lucide-react';
import { toast } from 'sonner';
import { MessageTime, Prose } from '@/components/ui/Typography';
import { ActionBar } from '@/components/common/ActionBar';
import { MOTION_FOUNDATION } from '@/lib/motion-config';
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

const AssistantThinkingInline: FC<{ status?: { type: string } }> = ({ status }) => {
  if (status?.type !== 'running') return null;
  return (
    <div className={`${styles.thinking} chat-message-text text-muted-foreground/70`} aria-live="polite">
      <span>思考中</span>
      <span className={styles.thinkingDots} aria-hidden>
        <span>.</span>
        <span>.</span>
        <span>.</span>
      </span>
    </div>
  );
};

const MessageBubble: FC<MessageBubbleProps> = ({ role, className }) => {
  const createdAt = useMessage((state) => state.createdAt);
  const isLast = useMessage((state) => state.isLast);
  const messageStatus = useMessage((state) => state.status?.type);
  const messagePartCount = useMessage((state) => state.content.length);
  const metadataCustom = useMessage((state) => state.metadata?.custom);

  const crisisLevel = resolveCrisisLevel(metadataCustom);
  const isAssistant = role === 'assistant';
  const isStreaming = isAssistant && messageStatus === 'running';
  const hasRenderedAssistantContent = isAssistant && messagePartCount > 0;
  const timeValue = createdAt instanceof Date
    ? createdAt.toISOString()
    : typeof createdAt === 'string' && createdAt
      ? createdAt
      : new Date().toISOString();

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
  const metaRowClassName = [
    styles.metaRow,
    isAssistant ? styles.assistantMetaRow : styles.userMetaRow,
  ].join(' ');

  return (
    <MessagePrimitive.Root className={rowClassName}>
      <div className={contentColClassName}>
        {isAssistant ? (
          <div className="group flex w-full min-w-0 flex-col items-start">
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

            <AuiIf condition={(s) => !s.thread.isRunning}>
              <ActionBar.Root placement="inline" variant="glass-pill" mode="group" className={cn('mt-2 self-start opacity-80', MOTION_FOUNDATION.css.hover.messageActions.className, MOTION_FOUNDATION.css.hover.messageActions.hover)}>
                <ActionBarPrimitive.Copy asChild>
                  <ActionBar.Item
                    label="复制消息"
                    tooltip="复制消息"
                    tooltipSide="bottom"
                    tooltipSideOffset={6}
                    tooltipDelayDuration={360}
                    onClick={() => showActionToast('已复制消息')}
                  >
                    <Copy size={14} />
                  </ActionBar.Item>
                </ActionBarPrimitive.Copy>

                <>
                  <ActionBar.Item
                    label="重新生成"
                    tooltip="重新生成"
                    tooltipSide="bottom"
                    tooltipSideOffset={6}
                    tooltipDelayDuration={360}
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('chat:regenerate-last-assistant'));
                      showActionToast('正在重新生成回答...');
                    }}
                  >
                      <RefreshCw size={14} />
                  </ActionBar.Item>

                  <ActionBarPrimitive.FeedbackPositive asChild>
                    <ActionBar.Item
                      label="有帮助"
                      tooltip="有帮助"
                      tooltipSide="bottom"
                      tooltipSideOffset={6}
                      tooltipDelayDuration={360}
                      onClick={() => showActionToast('已收到你的正向反馈')}
                    >
                      <ThumbsUp size={14} />
                    </ActionBar.Item>
                  </ActionBarPrimitive.FeedbackPositive>

                  <ActionBarPrimitive.FeedbackNegative asChild>
                    <ActionBar.Item
                      label="需要改进"
                      tooltip="需要改进"
                      tooltipSide="bottom"
                      tooltipSideOffset={6}
                      tooltipDelayDuration={360}
                      onClick={() => showActionToast('感谢反馈，我会继续优化回答')}
                    >
                      <ThumbsDown size={14} />
                    </ActionBar.Item>
                  </ActionBarPrimitive.FeedbackNegative>
                </>
              </ActionBar.Root>
            </AuiIf>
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

            <AuiIf condition={(s) => !s.thread.isRunning}>
              <ActionBar.Root variant="glass-pill" mode="group" className={cn('top-2 right-2 opacity-75', MOTION_FOUNDATION.css.hover.messageActions.className, MOTION_FOUNDATION.css.hover.messageActions.hover)}>
                <ActionBarPrimitive.Copy asChild>
                  <ActionBar.Item
                    label="复制消息"
                    tooltip="复制消息"
                    tooltipSide="left"
                    tooltipAlign="start"
                    tooltipSideOffset={6}
                    tooltipDelayDuration={260}
                    onClick={() => showActionToast('已复制消息')}
                  >
                    <Copy size={14} />
                  </ActionBar.Item>
                </ActionBarPrimitive.Copy>
              </ActionBar.Root>
            </AuiIf>
          </div>
        )}

        {isAssistant ? (
          <div className={metaRowClassName}>
            <MessageTime time={timeValue} className={styles.time} />
          </div>
        ) : null}
      </div>
    </MessagePrimitive.Root>
  );
};

export const UserMessageBubble: FC = () => <MessageBubble role="user" />;

export const AssistantMessageBubble: FC = () => <MessageBubble role="assistant" />;

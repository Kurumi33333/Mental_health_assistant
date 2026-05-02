import { type FC, useCallback, useEffect, useRef } from 'react';
import { AuiIf, ComposerPrimitive, useThreadComposer } from '@assistant-ui/react';
import { ArrowUp, CircleX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TOKENS } from '@/generated/tokens';
import styles from './MessageInput.module.css';

const MAX_HEIGHT = Number.parseFloat(TOKENS.shared['space-10']) * 5;

export const MessageInput: FC = () => {
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const text = useThreadComposer((state) => state.text);

  const resizeInput = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;

    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, MAX_HEIGHT);
    el.style.height = `${nextHeight}px`;
  }, []);

  useEffect(() => {
    resizeInput();
  }, [text, resizeInput]);

  const CHAR_SHOW = 200;
  const CHAR_WARN = 240;

  const counterPhase: 'hidden' | 'normal' | 'warn' =
    text.length <= CHAR_SHOW ? 'hidden'
    : text.length < CHAR_WARN ? 'normal'
    : 'warn';

  return (
    <div className={`input-capsule-shell input-capsule-shell-interactive ${styles.shadowShell}`}>
      <ComposerPrimitive.Root className={`glass-card glass-no-border rounded-[var(--radius-pill)] glass-pill-clip input-capsule input-capsule-interactive ${styles.root}`}>
        <div className={styles.inputWrap}>
          <ComposerPrimitive.Input
            ref={inputRef}
            autoFocus
            rows={1}
            onInput={resizeInput}
            placeholder="和我聊聊你的心情..."
            className={`input-capsule-field ${styles.input}`}
          />
        </div>

        <div className={styles.toolbar}>
          <div className={styles.counter} data-phase={counterPhase}>
            {counterPhase !== 'hidden' ? `${text.length} 字` : ''}
          </div>

          <div className={styles.actions}>
            <AuiIf condition={(s) => s.thread.isRunning}>
              <ComposerPrimitive.Cancel asChild>
                <Button
                  type="button"
                  variant="iconDanger"
                  size="iconMd"
                  tooltip="停止生成"
                  tooltipSide="top"
                  tooltipSideOffset={8}
                  tooltipDelayDuration={280}
                  aria-label="停止生成"
                >
                  {/* 停止按钮图标：可在此替换图标与 size */}
                  <CircleX size={16} />
                </Button>
              </ComposerPrimitive.Cancel>
            </AuiIf>

            <AuiIf condition={(s) => !s.thread.isRunning}>
              <ComposerPrimitive.Send asChild>
                <Button
                  type="submit"
                  variant="send"
                  size="iconMd"
                  tooltip="发送消息"
                  tooltipSide="top"
                  tooltipSideOffset={8}
                  tooltipDelayDuration={280}
                  aria-label="发送消息"
                >
                  {/* 发送按钮图标：可在此替换图标与 size */}
                  <ArrowUp size={18} />
                </Button>
              </ComposerPrimitive.Send>
            </AuiIf>
          </div>
        </div>
      </ComposerPrimitive.Root>
    </div>
  );
};

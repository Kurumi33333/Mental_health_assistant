import { type FC, useCallback, useEffect, useRef } from 'react';
import { AuiIf, ComposerPrimitive, useThreadComposer } from '@assistant-ui/react';
import { ArrowUp, CircleX } from 'lucide-react';
import styles from './MessageInput.module.css';

const MAX_HEIGHT = 200;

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

  const over200 = text.length > 200;

  return (
    <ComposerPrimitive.Root className={styles.root}>
      <div className={styles.inputWrap}>
        <ComposerPrimitive.Input
          ref={inputRef}
          autoFocus
          rows={1}
          onInput={resizeInput}
          placeholder="和我聊聊你的心情..."
          className={styles.input}
        />
      </div>

      <div className={styles.toolbar}>
        <div className={styles.counter}>{over200 ? `${text.length} 字` : ''}</div>

        <div className={styles.actions}>
          <AuiIf condition={(s) => s.thread.isRunning}>
            <ComposerPrimitive.Cancel asChild>
              <button type="button" className={`${styles.stopBtn} focus-ring-soft`} title="停止生成">
                {/* 停止按钮图标：可在此替换图标与 size */}
                <CircleX size={16} />
              </button>
            </ComposerPrimitive.Cancel>
          </AuiIf>

          <AuiIf condition={(s) => !s.thread.isRunning}>
            <ComposerPrimitive.Send asChild>
              <button type="submit" className={`${styles.sendBtn} focus-ring-soft`} title="发送消息">
                {/* 发送按钮图标：可在此替换图标与 size */}
                <ArrowUp size={18} />
              </button>
            </ComposerPrimitive.Send>
          </AuiIf>
        </div>
      </div>
    </ComposerPrimitive.Root>
  );
};

import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/utils';
import { AppTooltip } from '@/components/ui/tooltip';
import { formatDate, formatFullDateTime } from '@/lib/helpers';

type ProseCodeProps = ComponentPropsWithoutRef<'code'> & {
  inline?: boolean;
};

export interface ProseProps {
  markdown?: string;
  children?: string;
  className?: string;
}

export function Prose({ markdown, children, className }: ProseProps) {
  const content = markdown ?? children ?? '';

  return (
    <div className={cn('prose-wrapper text-[color:var(--msg-ai-text)]', className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children: mdChildren }) => <h1 className="text-[length:var(--font-size-chat-message)] mb-3 mt-6 font-semibold">{mdChildren}</h1>,
          h2: ({ children: mdChildren }) => <h2 className="text-token-body mb-3 mt-5 font-semibold">{mdChildren}</h2>,
          h3: ({ children: mdChildren }) => <h3 className="text-token-chat-bubble mb-2 mt-4 font-semibold">{mdChildren}</h3>,
          h4: ({ children: mdChildren }) => <h4 className="text-token-body mb-2 mt-4 font-semibold">{mdChildren}</h4>,
          h5: ({ children: mdChildren }) => <h5 className="text-token-body-sm mb-2 mt-3 font-semibold">{mdChildren}</h5>,
          h6: ({ children: mdChildren }) => <h6 className="text-token-body-sm mb-2 mt-3 font-semibold text-[color:var(--text-secondary)]">{mdChildren}</h6>,
          p: ({ children: mdChildren }) => <p className="my-2">{mdChildren}</p>,
          ul: ({ children: mdChildren }) => <ul className="my-2 list-disc space-y-1 pl-6">{mdChildren}</ul>,
          ol: ({ children: mdChildren }) => <ol className="my-2 list-decimal space-y-1 pl-6">{mdChildren}</ol>,
          blockquote: ({ children: mdChildren }) => (
            <blockquote className="my-3 border-l-4 pl-4 text-[color:var(--text-secondary)]" style={{ borderColor: 'var(--border-default)' }}>
              {mdChildren}
            </blockquote>
          ),
          code: ({ inline, className: mdClassName, children: mdChildren, ...props }: ProseCodeProps) => {
            if (inline) {
              return (
                <code
                  className={cn('text-token-body-sm rounded px-1.5 py-0.5 font-mono', mdClassName)}
                  style={{ background: 'var(--bg-elevated)' }}
                  {...props}
                >
                  {mdChildren}
                </code>
              );
            }

            return (
              <pre
                className="my-3 overflow-x-auto rounded p-3"
                style={{ background: 'var(--bg-elevated)' }}
              >
                <code className={cn('text-token-body-sm font-mono', mdClassName)} {...props}>
                  {mdChildren}
                </code>
              </pre>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export interface MessageTimeProps {
  time: string;
  className?: string;
}

export function MessageTime({ time, className }: MessageTimeProps) {
  const full = formatFullDateTime(time);
  const relative = formatDate(time, 'relative');

  return (
    <AppTooltip content={full}>
      <time
        dateTime={time}
        className={cn('text-token-meta text-[color:var(--text-tertiary)]', className)}
      >
        {relative}
      </time>
    </AppTooltip>
  );
}

export interface NameTagProps {
  children?: ReactNode;
  className?: string;
}

export function UserName({ children = '你', className }: NameTagProps) {
  return <strong className={cn('font-medium text-[color:var(--text-primary)]', className)}>{children}</strong>;
}

export function BotName({ children = '心理助手', className }: NameTagProps) {
  return <strong className={cn('font-medium text-[color:var(--text-secondary)]', className)}>{children}</strong>;
}

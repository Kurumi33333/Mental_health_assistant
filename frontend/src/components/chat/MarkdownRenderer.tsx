import React from 'react';
import { cn } from '@/lib/utils';
import { AppTooltip } from '@/components/ui/tooltip';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

/** react-markdown 组件覆盖的通用子元素属性 */
type MdChildren = { children?: React.ReactNode };

type SyntaxHighlighterRuntimeProps = {
  style?: React.CSSProperties | Record<string, React.CSSProperties>;
  language?: string;
  PreTag?: keyof React.JSX.IntrinsicElements | React.ComponentType<{ children?: React.ReactNode }>;
  customStyle?: React.CSSProperties;
  codeTagProps?: React.HTMLAttributes<HTMLElement>;
  children?: React.ReactNode;
} & Record<string, unknown>;

type MarkdownCodeRendererProps = {
  inline?: boolean;
  className?: string;
  children?: React.ReactNode;
} & React.HTMLAttributes<HTMLElement>;

type MarkdownLibs = {
  ReactMarkdown: typeof import('react-markdown').default;
  remarkGfm?: object;
  SyntaxHighlighter?: React.ComponentType<SyntaxHighlighterRuntimeProps> & {
    registerLanguage?: (name: string, language: unknown) => void;
  };
  oneDark?: Record<string, React.CSSProperties>;
};

let cachedMarkdownLibs: MarkdownLibs | null = null;
let markdownLibsPromise: Promise<MarkdownLibs | null> | null = null;

const loadMarkdownLibs = async (): Promise<MarkdownLibs | null> => {
  if (cachedMarkdownLibs) {
    return cachedMarkdownLibs;
  }

  if (!markdownLibsPromise) {
    markdownLibsPromise = Promise.all([
      import('react-markdown').then(mod => mod.default).catch(() => null),
      import('remark-gfm').then(mod => mod.default).catch(() => null),
      import('react-syntax-highlighter/dist/esm/prism-async-light').then(mod => mod.default).catch(() => null),
      import('react-syntax-highlighter/dist/esm/styles/prism').then(mod => mod.oneDark).catch(() => null),
      import('react-syntax-highlighter/dist/esm/languages/prism/javascript').then(mod => mod.default).catch(() => null),
      import('react-syntax-highlighter/dist/esm/languages/prism/jsx').then(mod => mod.default).catch(() => null),
      import('react-syntax-highlighter/dist/esm/languages/prism/typescript').then(mod => mod.default).catch(() => null),
      import('react-syntax-highlighter/dist/esm/languages/prism/tsx').then(mod => mod.default).catch(() => null),
      import('react-syntax-highlighter/dist/esm/languages/prism/json').then(mod => mod.default).catch(() => null),
      import('react-syntax-highlighter/dist/esm/languages/prism/bash').then(mod => mod.default).catch(() => null),
      import('react-syntax-highlighter/dist/esm/languages/prism/python').then(mod => mod.default).catch(() => null),
      import('react-syntax-highlighter/dist/esm/languages/prism/markdown').then(mod => mod.default).catch(() => null),
    ])
      .then(([
        markdown,
        gfm,
        highlighter,
        theme,
        jsLang,
        jsxLang,
        tsLang,
        tsxLang,
        jsonLang,
        bashLang,
        pyLang,
        mdLang,
      ]) => {
        if (!markdown) {
          return null;
        }

        if (highlighter?.registerLanguage) {
          if (jsLang) highlighter.registerLanguage('javascript', jsLang);
          if (jsxLang) highlighter.registerLanguage('jsx', jsxLang);
          if (tsLang) highlighter.registerLanguage('typescript', tsLang);
          if (tsxLang) highlighter.registerLanguage('tsx', tsxLang);
          if (jsonLang) highlighter.registerLanguage('json', jsonLang);
          if (bashLang) highlighter.registerLanguage('bash', bashLang);
          if (pyLang) highlighter.registerLanguage('python', pyLang);
          if (mdLang) highlighter.registerLanguage('markdown', mdLang);
        }

        cachedMarkdownLibs = {
          ReactMarkdown: markdown,
          remarkGfm: gfm ?? undefined,
          SyntaxHighlighter: highlighter ?? undefined,
          oneDark: theme ?? undefined,
        };

        return cachedMarkdownLibs;
      })
      .catch(() => null)
      .finally(() => {
        markdownLibsPromise = null;
      });
  }

  return markdownLibsPromise;
};

/**
 * MarkdownRenderer - 完整支持 Markdown 的渲染器
 * 支持：标题、列表、代码块、链接、粗体、斜体、引用等
 */
export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ 
  content, 
  className 
}) => {
  const [libs, setLibs] = React.useState<MarkdownLibs | null>(cachedMarkdownLibs);

  React.useEffect(() => {
    if (!libs) {
      let mounted = true;
      loadMarkdownLibs().then(loaded => {
        if (mounted && loaded) {
          setLibs(loaded);
        }
      });
      return () => {
        mounted = false;
      };
    }
  }, [libs]);

  const ReactMarkdownComponent = libs?.ReactMarkdown;
  const remarkGfm = libs?.remarkGfm;
  const SyntaxHighlighter = libs?.SyntaxHighlighter;
  const oneDark = libs?.oneDark;

  // 如果库未加载，使用简单的文本显示
  if (!ReactMarkdownComponent) {
    return (
      <div className={cn("markdown-content", className)}>
        <div 
          className="whitespace-pre-wrap"
          style={{
            minHeight: '1.6em',
            contain: 'layout style'
          }}
        >
          {content}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("markdown-content", className)}>
      <ReactMarkdownComponent
        remarkPlugins={remarkGfm ? [remarkGfm] : []}
        components={{
          // 代码块
          code({ inline, className, children, ...props }: MarkdownCodeRendererProps) {
            const match = /language-(\w+)/.exec(className || '');
            const language = match ? match[1] : '';
            const codeProps = props as React.HTMLAttributes<HTMLElement>;
            
            return !inline && SyntaxHighlighter ? (
              <SyntaxHighlighter
                style={oneDark}
                language={language || 'text'}
                PreTag="div"
                customStyle={{
                  margin: 0,
                  background: 'transparent',
                  border: 'none',
                  borderRadius: 0,
                  fontSize: 'var(--font-size-body-sm)',
                  lineHeight: '2',
                  padding: 0,
                  boxShadow: 'none',
                }}
                codeTagProps={{
                  style: {
                    background: 'transparent',
                    border: 'none',
                    padding: 0,
                    margin: 0,
                    borderRadius: 0,
                    boxShadow: 'none',
                  }
                }}
                {...props}
              >
                {String(children).replace(/\n$/, '')}
              </SyntaxHighlighter>
            ) : (
              <code {...codeProps}>
                {children}
              </code>
            );
          },
          // 链接
          a({ href, children }: { href?: string; children?: React.ReactNode }) {
            // 获取链接文本
            const rawLinkText = typeof children === 'string'
              ? children
              : Array.isArray(children)
                ? children.join('')
                : href;
            const linkText = rawLinkText ?? '';
            
            // 判断是否为长 URL（超过 50 个字符）
            const isLongUrl = linkText.length > 50 && linkText.startsWith('http');
            
            // 提取域名用于显示
            const getDisplayText = (url?: string) => {
              if (!isLongUrl) return linkText;
              if (!url) return linkText;
              
              try {
                const urlObj = new URL(url);
                const domain = urlObj.hostname.replace('www.', '');
                const path = urlObj.pathname;
                
                // 如果路径有文章ID或标题，尝试提取
                if (path.includes('article') || path.includes('details')) {
                  return `${domain}/...`;
                }
                
                return domain;
              } catch {
                // 如果URL解析失败，截断显示
                return linkText.substring(0, 40) + '...';
              }
            };
            
            const displayText = getDisplayText(href);
            const linkTooltip = isLongUrl ? linkText : undefined;
            
            return (
              <AppTooltip content={linkTooltip}>
                <a 
                  href={href} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-[color:var(--text-brand)] hover:border-b hover:border-[color:var(--text-brand)] transition-[color,border-color] motion-duration-fast"
                >
                  {displayText}
                </a>
              </AppTooltip>
            );
          },
          // 段落
          p({ children }: MdChildren) {
            return <p className="leading-[1.8] mb-[0.9em]">{children}</p>;
          },
          // 脚注上标在聊天场景容易形成裸标记噪声，先隐藏
          sup() {
            return null;
          },
          // 标题
          h1({ children }: MdChildren) {
            return <h1 className="text-[length:var(--font-size-chat-message)] font-semibold mt-6 mb-3 text-foreground/92">{children}</h1>;
          },
          h2({ children }: MdChildren) {
            return <h2 className="text-token-body font-semibold mt-5 mb-2.5 text-foreground/92">{children}</h2>;
          },
          h3({ children }: MdChildren) {
            return <h3 className="text-token-chat-bubble font-semibold mt-4 mb-2 text-foreground/92">{children}</h3>;
          },
          h4({ children }: MdChildren) {
            return <h4 className="text-token-body-sm font-semibold mt-3 mb-2 text-foreground/92">{children}</h4>;
          },
          // 列表
          ul({ children }: MdChildren) {
            return <ul className="list-disc space-y-1">{children}</ul>;
          },
          ol({ children }: MdChildren) {
            return <ol className="list-decimal space-y-1">{children}</ol>;
          },
          li({ children }: MdChildren) {
            return <li className="leading-[1.7]">{children}</li>;
          },
          // 引用块
          blockquote({ children }: MdChildren) {
            return (
              <blockquote className="my-3 border-l-3 border-border/80 bg-accent/28 py-2 pl-4 text-foreground/65">
                {children}
              </blockquote>
            );
          },
          // 表格
          table({ children }: MdChildren) {
            return (
              <div className="overflow-x-auto my-4">
                <table className="min-w-full border-collapse border border-border/70">
                  {children}
                </table>
              </div>
            );
          },
          thead({ children }: MdChildren) {
            return <thead className="bg-accent/40">{children}</thead>;
          },
          th({ children }: MdChildren) {
            return (
              <th className="border border-border/70 px-4 py-2 text-left font-semibold text-foreground/88">
                {children}
              </th>
            );
          },
          td({ children }: MdChildren) {
            return (
              <td className="border border-border/70 px-4 py-2 text-foreground/82">
                {children}
              </td>
            );
          },
          // 分割线
          hr() {
            return <hr className="my-6 border-t border-border/70" />;
          },
          // 强调
          strong({ children }: MdChildren) {
            return <strong className="font-semibold text-foreground/92">{children}</strong>;
          },
          em({ children }: MdChildren) {
            return <em className="italic">{children}</em>;
          },
        }}
      >
        {content}
      </ReactMarkdownComponent>
    </div>
  );
};

export default MarkdownRenderer;


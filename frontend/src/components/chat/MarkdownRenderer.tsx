import React from 'react';
import { cn } from '@/lib/utils';
import DOMPurify from 'isomorphic-dompurify';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

type MarkdownLibs = {
  ReactMarkdown: any;
  remarkGfm?: any;
  SyntaxHighlighter?: any;
  oneDark?: any;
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
      import('react-syntax-highlighter').then(mod => mod.Prism).catch(() => null),
      import('react-syntax-highlighter/dist/esm/styles/prism').then(mod => mod.oneDark).catch(() => null),
    ])
      .then(([markdown, gfm, highlighter, theme]) => {
        if (!markdown) {
          return null;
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

// 预加载 Markdown 库，减少首次渲染的布局跳动
if (typeof window !== 'undefined') {
  void loadMarkdownLibs();
}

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

  // 清理内容，防止 XSS 攻击
  const sanitizedContent = React.useMemo(() => {
    return DOMPurify.sanitize(content, {
      ALLOWED_TAGS: [
        // 基本格式
        'p', 'br', 'span', 'div',
        // 标题
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        // 列表
        'ul', 'ol', 'li',
        // 链接和强调
        'a', 'strong', 'em', 'b', 'i', 'u', 's', 'del',
        // 代码
        'code', 'pre',
        // 引用和分割线
        'blockquote', 'hr',
        // 表格
        'table', 'thead', 'tbody', 'tr', 'th', 'td',
        // 其他
        'img'
      ],
      ALLOWED_ATTR: ['href', 'target', 'rel', 'class', 'src', 'alt', 'title'],
      ALLOW_DATA_ATTR: false,
    });
  }, [content]);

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
          {sanitizedContent}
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
          code({ node, inline, className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '');
            const language = match ? match[1] : '';
            
            return !inline && SyntaxHighlighter ? (
              <SyntaxHighlighter
                style={oneDark}
                language={language || 'text'}
                PreTag="div"
                customStyle={{
                  margin: 0,
                  background: 'transparent !important',
                  border: 'none !important',
                  borderRadius: 0,
                  fontSize: '0.88em',
                  lineHeight: '2',
                  padding: 0,
                  boxShadow: 'none',
                }}
                codeTagProps={{
                  style: {
                    background: 'transparent !important',
                    border: 'none !important',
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
              <code {...props}>
                {children}
              </code>
            );
          },
          // 链接
          a({ href, children }: any) {
            // 获取链接文本
            const linkText = typeof children === 'string' ? children : 
                           Array.isArray(children) ? children.join('') : href;
            
            // 判断是否为长 URL（超过 50 个字符）
            const isLongUrl = linkText.length > 50 && linkText.startsWith('http');
            
            // 提取域名用于显示
            const getDisplayText = (url: string) => {
              if (!isLongUrl) return linkText;
              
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
            
            return (
              <a 
                href={href} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-primary hover:border-b hover:border-primary/80 transition-all duration-150"
                title={isLongUrl ? linkText : undefined}
              >
                {displayText}
              </a>
            );
          },
          // 段落
          p({ children }: any) {
            return <p>{children}</p>;
          },
          // 标题
          h1({ children }: any) {
            return <h1 className="text-[1.5em] font-semibold mt-6 mb-3 text-foreground/92">{children}</h1>;
          },
          h2({ children }: any) {
            return <h2 className="text-[1.3em] font-semibold mt-5 mb-2.5 text-foreground/92">{children}</h2>;
          },
          h3({ children }: any) {
            return <h3 className="text-[1.15em] font-semibold mt-4 mb-2 text-foreground/92">{children}</h3>;
          },
          h4({ children }: any) {
            return <h4 className="text-[1.05em] font-semibold mt-3 mb-2 text-foreground/92">{children}</h4>;
          },
          // 列表
          ul({ children }: any) {
            return <ul className="list-disc space-y-1">{children}</ul>;
          },
          ol({ children }: any) {
            return <ol className="list-decimal space-y-1">{children}</ol>;
          },
          li({ children }: any) {
            return <li className="leading-[1.7]">{children}</li>;
          },
          // 引用块
          blockquote({ children }: any) {
            return (
              <blockquote className="border-l-3 border-black/[0.10] dark:border-white/[0.12] pl-4 py-2 my-3 bg-black/[0.02] dark:bg-white/[0.02] text-foreground/65">
                {children}
              </blockquote>
            );
          },
          // 表格
          table({ children }: any) {
            return (
              <div className="overflow-x-auto my-4">
                <table className="min-w-full border-collapse border border-black/[0.08] dark:border-white/[0.10]">
                  {children}
                </table>
              </div>
            );
          },
          thead({ children }: any) {
            return <thead className="bg-black/[0.03] dark:bg-white/[0.04]">{children}</thead>;
          },
          th({ children }: any) {
            return (
              <th className="border border-black/[0.08] dark:border-white/[0.10] px-4 py-2 text-left font-semibold text-foreground/88">
                {children}
              </th>
            );
          },
          td({ children }: any) {
            return (
              <td className="border border-black/[0.08] dark:border-white/[0.10] px-4 py-2 text-foreground/82">
                {children}
              </td>
            );
          },
          // 分割线
          hr() {
            return <hr className="border-t border-black/[0.08] dark:border-white/[0.10] my-6" />;
          },
          // 强调
          strong({ children }: any) {
            return <strong className="font-semibold text-foreground/92">{children}</strong>;
          },
          em({ children }: any) {
            return <em className="italic">{children}</em>;
          },
        }}
      >
        {sanitizedContent}
      </ReactMarkdownComponent>
    </div>
  );
};

export default MarkdownRenderer;

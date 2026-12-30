'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

function sanitizeHref(href?: string): string | undefined {
  if (!href) return undefined;
  const trimmed = href.trim();
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  ) {
    return trimmed;
  }
  return undefined;
}

/**
 * Safe Markdown renderer for FreshMart AI assistant messages.
 * - Uses react-markdown + remark-gfm without rehype-raw (XSS-safe; raw HTML is escaped).
 * - Supports bold, italic, headings, bullet/numbered lists, inline & fenced code blocks,
 *   line breaks, Bengali & English text, and safe links.
 */
export default function AiMessageMarkdown({ content }: { content: string }) {
  if (!content) return null;

  return (
    <div className="w-full min-w-0 max-w-full space-y-2 overflow-visible break-words text-sm leading-relaxed text-text-heading [overflow-wrap:anywhere]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => (
            <p className="whitespace-pre-wrap break-words leading-relaxed last:mb-0">
              {children}
            </p>
          ),
          strong: ({ children }) => (
            <strong className="font-bold text-text-heading">{children}</strong>
          ),
          em: ({ children }) => <em className="italic">{children}</em>,
          h1: ({ children }) => (
            <h3 className="mt-2 text-base font-black tracking-tight text-text-heading first:mt-0">
              {children}
            </h3>
          ),
          h2: ({ children }) => (
            <h4 className="mt-2 text-sm font-extrabold tracking-tight text-text-heading first:mt-0">
              {children}
            </h4>
          ),
          h3: ({ children }) => (
            <h5 className="mt-1.5 text-sm font-bold text-brand-teal first:mt-0">
              {children}
            </h5>
          ),
          h4: ({ children }) => (
            <h6 className="mt-1.5 text-xs font-bold uppercase tracking-wide text-brand-teal first:mt-0">
              {children}
            </h6>
          ),
          ul: ({ children }) => (
            <ul className="my-1.5 list-disc space-y-1 pl-5">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="my-1.5 list-decimal space-y-1 pl-5">{children}</ol>
          ),
          li: ({ children }) => (
            <li className="pl-0.5 leading-relaxed">{children}</li>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-2 border-l-2 border-brand-teal/60 bg-soft-aqua/30 px-3 py-1.5 text-xs italic text-text-secondary">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-2 border-border-subtle" />,
          a: ({ href, children }) => {
            const safe = sanitizeHref(href);
            if (!safe) return <span>{children}</span>;
            const isExternal = safe.startsWith('http');
            return (
              <a
                href={safe}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                className="font-semibold text-brand-teal underline underline-offset-2 hover:text-brand-teal-hover"
              >
                {children}
              </a>
            );
          },
          pre: ({ children }) => (
            <pre className="my-2 overflow-x-auto rounded-xl border border-border-subtle bg-page-bg p-3 font-mono text-xs leading-5 text-text-heading">
              {children}
            </pre>
          ),
          code: ({ className, children }) => {
            const isBlock = Boolean(className?.includes('language-'));
            if (isBlock) {
              return <code className="font-mono text-xs">{children}</code>;
            }
            return (
              <code className="rounded bg-soft-aqua/55 px-1.5 py-0.5 font-mono text-[12px] font-semibold text-brand-teal">
                {children}
              </code>
            );
          },
          table: ({ children }) => (
            <div className="my-2 overflow-x-auto rounded-xl border border-border-subtle">
              <table className="w-full min-w-[260px] text-left text-xs">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-page-bg text-[11px] font-bold uppercase text-text-secondary">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="border-b border-border-subtle px-2.5 py-1.5">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-b border-border-subtle/70 px-2.5 py-1.5 last:border-b-0">
              {children}
            </td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

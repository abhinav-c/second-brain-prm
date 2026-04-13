"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";

interface WikiViewerProps {
  slug: string;
  content: string;
  links: string[];
  onNavigate: (slug: string) => void;
}

export default function WikiViewer({
  slug,
  content,
  links,
  onNavigate,
}: WikiViewerProps) {
  // Replace [[wiki-links]] with clickable spans before rendering
  const processedContent = content.replace(
    /\[\[([^\]]+)\]\]/g,
    (_, linkSlug) => `[${linkSlug}](#wiki-link:${linkSlug})`
  );

  const components: Components = {
    a: ({ href, children, ...props }) => {
      if (href?.startsWith("#wiki-link:")) {
        const targetSlug = href.replace("#wiki-link:", "");
        return (
          <button
            onClick={() => onNavigate(targetSlug)}
            className="text-accent hover:text-accent-hover underline underline-offset-2 cursor-pointer font-medium"
          >
            {children}
          </button>
        );
      }
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent hover:text-accent-hover underline underline-offset-2"
          {...props}
        >
          {children}
        </a>
      );
    },
    h1: ({ children }) => (
      <h1 className="text-3xl font-bold mt-8 mb-4 first:mt-0">{children}</h1>
    ),
    h2: ({ children }) => (
      <h2 className="text-2xl font-semibold mt-6 mb-3 border-b border-border pb-2">
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3 className="text-xl font-semibold mt-5 mb-2">{children}</h3>
    ),
    h4: ({ children }) => (
      <h4 className="text-lg font-medium mt-4 mb-2">{children}</h4>
    ),
    p: ({ children }) => (
      <p className="mb-4 leading-7 text-foreground/90">{children}</p>
    ),
    ul: ({ children }) => (
      <ul className="mb-4 ml-6 list-disc space-y-1">{children}</ul>
    ),
    ol: ({ children }) => (
      <ol className="mb-4 ml-6 list-decimal space-y-1">{children}</ol>
    ),
    li: ({ children }) => (
      <li className="leading-7 text-foreground/90">{children}</li>
    ),
    code: ({ className, children, ...props }) => {
      const isInline = !className;
      if (isInline) {
        return (
          <code className="bg-border/50 rounded px-1.5 py-0.5 text-sm font-mono" {...props}>
            {children}
          </code>
        );
      }
      return (
        <code className={`${className} block`} {...props}>
          {children}
        </code>
      );
    },
    pre: ({ children }) => (
      <pre className="mb-4 rounded-lg bg-sidebar-bg border border-border p-4 overflow-x-auto text-sm font-mono">
        {children}
      </pre>
    ),
    table: ({ children }) => (
      <div className="mb-4 overflow-x-auto">
        <table className="w-full border-collapse border border-border text-sm">
          {children}
        </table>
      </div>
    ),
    thead: ({ children }) => (
      <thead className="bg-sidebar-bg">{children}</thead>
    ),
    th: ({ children }) => (
      <th className="border border-border px-3 py-2 text-left font-semibold">
        {children}
      </th>
    ),
    td: ({ children }) => (
      <td className="border border-border px-3 py-2">{children}</td>
    ),
    blockquote: ({ children }) => (
      <blockquote className="mb-4 border-l-4 border-accent pl-4 italic text-muted">
        {children}
      </blockquote>
    ),
    strong: ({ children }) => (
      <strong className="font-semibold text-foreground">{children}</strong>
    ),
    hr: () => <hr className="my-6 border-border" />,
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 py-4 sm:px-8 sm:py-6">
        {/* Backlinks bar */}
        {links.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-muted font-medium">Links to:</span>
            {links.map((link) => (
              <button
                key={link}
                onClick={() => onNavigate(link)}
                className="rounded-full bg-accent/10 px-2.5 py-1 text-accent hover:bg-accent/20 transition-colors"
              >
                {link}
              </button>
            ))}
          </div>
        )}

        {/* Markdown content */}
        <article className="prose-custom">
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
            {processedContent}
          </ReactMarkdown>
        </article>
      </div>
    </div>
  );
}

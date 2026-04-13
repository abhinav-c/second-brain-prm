"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";

interface HistoryEntry {
  role: "user" | "assistant";
  content: string;
}

interface AskPanelProps {
  onNavigateWiki?: (slug: string) => void;
}

export default function AskPanel({ onNavigateWiki }: AskPanelProps) {
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [streamContent, setStreamContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Auto-scroll to bottom when new content arrives
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, streamContent]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const ask = useCallback(async () => {
    const q = question.trim();
    if (!q || streaming) return;

    setError(null);
    setQuestion("");
    setStreaming(true);
    setStreamContent("");

    // Add user message to history
    const newHistory: HistoryEntry[] = [...history, { role: "user", content: q }];
    setHistory(newHistory);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          history: newHistory.slice(0, -1), // Send previous history, not current question
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Request failed");
        setStreaming(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        setError("No response stream");
        setStreaming(false);
        return;
      }

      const decoder = new TextDecoder();
      let fullContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value, { stream: true });
        const lines = text.split("\n");

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();

          if (payload === "[DONE]") break;

          try {
            const parsed = JSON.parse(payload);
            if (parsed.error) {
              setError(parsed.error);
              break;
            }
            if (parsed.content) {
              fullContent += parsed.content;
              setStreamContent(fullContent);
            }
          } catch {
            // Skip malformed JSON lines
          }
        }
      }

      // Finalize: move streamed content into history
      if (fullContent) {
        setHistory((prev) => [...prev, { role: "assistant", content: fullContent }]);
      }
      setStreamContent("");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        // User cancelled
      } else {
        setError(err instanceof Error ? err.message : "Stream failed");
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }, [question, history, streaming]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    setStreamContent("");
    setError(null);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      ask();
    }
  };

  // Markdown components for answer rendering with wiki link support
  const mdComponents: Components = {
    a: ({ href, children, ...props }) => (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-accent hover:text-accent-hover underline underline-offset-2"
        {...props}
      >
        {children}
      </a>
    ),
    p: ({ children }) => {
      // Parse [[wiki-links]] in text content
      if (typeof children === "string" || Array.isArray(children)) {
        return <p className="mb-3 leading-7">{renderWithWikiLinks(children)}</p>;
      }
      return <p className="mb-3 leading-7">{children}</p>;
    },
    h1: ({ children }) => <h1 className="text-2xl font-bold mt-6 mb-3">{children}</h1>,
    h2: ({ children }) => <h2 className="text-xl font-semibold mt-5 mb-2">{children}</h2>,
    h3: ({ children }) => <h3 className="text-lg font-semibold mt-4 mb-2">{children}</h3>,
    ul: ({ children }) => <ul className="mb-3 ml-5 list-disc space-y-1">{children}</ul>,
    ol: ({ children }) => <ol className="mb-3 ml-5 list-decimal space-y-1">{children}</ol>,
    li: ({ children }) => <li className="leading-7">{renderWithWikiLinks(children)}</li>,
    code: ({ className, children, ...props }) => {
      const isInline = !className;
      if (isInline) {
        return (
          <code className="bg-border/50 rounded px-1.5 py-0.5 text-sm font-mono" {...props}>
            {children}
          </code>
        );
      }
      return <code className={`${className} block`} {...props}>{children}</code>;
    },
    pre: ({ children }) => (
      <pre className="mb-3 rounded-lg bg-sidebar-bg border border-border p-3 overflow-x-auto text-sm font-mono">
        {children}
      </pre>
    ),
    strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
    blockquote: ({ children }) => (
      <blockquote className="mb-3 border-l-4 border-accent pl-4 italic text-muted">
        {children}
      </blockquote>
    ),
  };

  function renderWithWikiLinks(children: React.ReactNode): React.ReactNode {
    if (typeof children === "string") {
      const parts = children.split(/(\[\[[^\]]+\]\])/g);
      return parts.map((part, i) => {
        const match = part.match(/^\[\[([^\]]+)\]\]$/);
        if (match) {
          const slug = match[1];
          return (
            <button
              key={i}
              onClick={() => onNavigateWiki?.(slug)}
              className="text-accent hover:text-accent-hover underline underline-offset-2 cursor-pointer font-medium"
            >
              {slug}
            </button>
          );
        }
        return part;
      });
    }
    if (Array.isArray(children)) {
      return children.map((child, i) => (
        <span key={i}>{renderWithWikiLinks(child)}</span>
      ));
    }
    return children;
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-6 py-2">
        <span className="text-xs text-muted">
          {history.length > 0
            ? `${Math.floor(history.length / 2)} exchange${Math.floor(history.length / 2) !== 1 ? "s" : ""}`
            : "Ask anything about your knowledge base"}
        </span>
        {history.length > 0 && (
          <button
            onClick={clearHistory}
            className="rounded px-2 py-1 text-xs text-muted hover:bg-border/50 transition-colors"
          >
            Clear history
          </button>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-4 sm:px-6 sm:py-4">
        {history.length === 0 && !streaming && (
          <div className="flex flex-col items-center justify-center h-full text-muted">
            <p className="text-4xl mb-4">💬</p>
            <p className="text-lg font-medium mb-2">Ask your Second Brain</p>
            <p className="text-sm text-center max-w-md">
              Ask questions about your wiki content. The AI has access to all{" "}
              wiki articles and will cite sources using [[wiki-links]].
            </p>
            <div className="mt-6 flex flex-wrap gap-2 justify-center max-w-lg">
              {[
                "What are the phases of change management?",
                "How does EBOM differ from MBOM?",
                "Explain the BOP Builder",
                "Summarize the ECN Gearmotor changes",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => {
                    setQuestion(suggestion);
                    inputRef.current?.focus();
                  }}
                  className="rounded-full border border-border px-3 py-1.5 text-xs text-muted hover:border-accent hover:text-accent transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {history.map((entry, i) => (
          <div
            key={i}
            className={`flex ${entry.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[90%] sm:max-w-[80%] rounded-xl px-3 py-2.5 sm:px-4 sm:py-3 ${
                entry.role === "user"
                  ? "bg-accent text-white"
                  : "bg-sidebar-bg border border-border"
              }`}
            >
              {entry.role === "user" ? (
                <p className="text-sm whitespace-pre-wrap">{entry.content}</p>
              ) : (
                <div className="text-sm prose-sm">
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
                    {entry.content}
                  </ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Streaming response */}
        {streaming && streamContent && (
          <div className="flex justify-start">
            <div className="max-w-[80%] rounded-xl px-4 py-3 bg-sidebar-bg border border-border">
              <div className="text-sm prose-sm">
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
                  {streamContent}
                </ReactMarkdown>
              </div>
            </div>
          </div>
        )}

        {/* Thinking indicator */}
        {streaming && !streamContent && (
          <div className="flex justify-start">
            <div className="rounded-xl px-4 py-3 bg-sidebar-bg border border-border">
              <div className="flex items-center gap-2 text-sm text-muted">
                <span className="inline-flex gap-1">
                  <span className="animate-bounce" style={{ animationDelay: "0ms" }}>·</span>
                  <span className="animate-bounce" style={{ animationDelay: "150ms" }}>·</span>
                  <span className="animate-bounce" style={{ animationDelay: "300ms" }}>·</span>
                </span>
                Thinking...
              </div>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mx-auto max-w-md rounded-lg bg-red-100 px-4 py-3 text-sm text-red-800 dark:bg-red-900/30 dark:text-red-400">
            {error}
          </div>
        )}
      </div>

      {/* Input */}
      <div className="border-t border-border px-3 py-3 sm:px-6 sm:py-4">
        <div className="flex items-end gap-2 sm:gap-3 max-w-4xl mx-auto">
          <textarea
            ref={inputRef}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question..."
            rows={1}
            className="flex-1 resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm focus:border-accent focus:outline-none"
            style={{ maxHeight: "120px" }}
            onInput={(e) => {
              const t = e.currentTarget;
              t.style.height = "auto";
              t.style.height = Math.min(t.scrollHeight, 120) + "px";
            }}
          />
          {streaming ? (
            <button
              onClick={stop}
              className="shrink-0 rounded-xl bg-red-500 px-5 py-3 text-sm font-medium text-white hover:bg-red-600 transition-colors"
            >
              Stop
            </button>
          ) : (
            <button
              onClick={ask}
              disabled={!question.trim()}
              className="shrink-0 rounded-xl bg-accent px-5 py-3 text-sm font-medium text-white hover:bg-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Ask
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

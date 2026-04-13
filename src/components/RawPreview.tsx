"use client";

import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface PreviewData {
  type: "text" | "image" | "office" | "video" | "unknown";
  name: string;
  extension: string;
  size: number;
  modified: string;
  content?: string;
  dataUrl?: string;
}

interface RawPreviewProps {
  filePath: string | null;
}

const TYPE_LABELS: Record<string, string> = {
  ".pptx": "PowerPoint Presentation",
  ".docx": "Word Document",
  ".xlsx": "Excel Spreadsheet",
  ".pdf": "PDF Document",
  ".mp4": "Video (MP4)",
  ".webm": "Video (WebM)",
  ".mov": "Video (MOV)",
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString();
}

export default function RawPreview({ filePath }: RawPreviewProps) {
  const [data, setData] = useState<PreviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!filePath) {
      setData(null);
      return;
    }

    setLoading(true);
    setError(null);
    fetch(`/api/raw/preview?path=${encodeURIComponent(filePath)}`)
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load preview");
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [filePath]);

  if (!filePath) {
    return (
      <div className="flex h-full items-center justify-center text-muted">
        <div className="text-center">
          <p className="text-4xl mb-4">👈</p>
          <p className="text-lg font-medium">Select a file</p>
          <p className="text-sm">Click a file in the sidebar to preview it</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-muted">
        <div className="flex items-center gap-2">
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Loading preview...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="rounded-lg bg-red-100 px-4 py-3 text-sm text-red-800 dark:bg-red-900/30 dark:text-red-400">
          {error}
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* File header */}
      <div className="shrink-0 border-b border-border px-4 py-3 sm:px-6">
        <h3 className="text-sm font-semibold truncate">{data.name}</h3>
        <div className="flex items-center gap-3 mt-1 text-xs text-muted">
          <span>{formatSize(data.size)}</span>
          <span>·</span>
          <span>{formatDate(data.modified)}</span>
          <span>·</span>
          <span className="uppercase">{data.extension.replace(".", "")}</span>
        </div>
      </div>

      {/* Preview content */}
      <div className="flex-1 overflow-y-auto">
        {/* Text preview */}
        {data.type === "text" && data.content !== undefined && (
          <div className="max-w-4xl mx-auto px-4 py-4 sm:px-8 sm:py-6">
            {data.extension === ".md" ? (
              <article className="prose-custom">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{data.content}</ReactMarkdown>
              </article>
            ) : (
              <pre className="whitespace-pre-wrap text-sm font-mono leading-relaxed text-foreground/90">
                {data.content}
              </pre>
            )}
          </div>
        )}

        {/* Image preview */}
        {data.type === "image" && data.dataUrl && (
          <div className="flex items-center justify-center p-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={data.dataUrl}
              alt={data.name}
              className="max-w-full max-h-[70vh] rounded-lg border border-border shadow-sm object-contain"
            />
          </div>
        )}

        {/* Office document (no inline preview) */}
        {data.type === "office" && (
          <div className="flex h-full items-center justify-center text-muted">
            <div className="text-center max-w-sm">
              <p className="text-5xl mb-4">
                {data.extension === ".pptx" && "📊"}
                {data.extension === ".docx" && "📝"}
                {data.extension === ".xlsx" && "📈"}
                {data.extension === ".pdf" && "📕"}
              </p>
              <p className="text-lg font-medium mb-1">{data.name}</p>
              <p className="text-sm mb-4">
                {TYPE_LABELS[data.extension] || "Document"} · {formatSize(data.size)}
              </p>
              <p className="text-xs text-muted/70">
                No inline preview available for this file type.
                <br />
                Open it in its native application to view.
              </p>
            </div>
          </div>
        )}

        {/* Video (no inline preview) */}
        {data.type === "video" && (
          <div className="flex h-full items-center justify-center text-muted">
            <div className="text-center max-w-sm">
              <p className="text-5xl mb-4">🎬</p>
              <p className="text-lg font-medium mb-1">{data.name}</p>
              <p className="text-sm mb-4">
                {TYPE_LABELS[data.extension] || "Video"} · {formatSize(data.size)}
              </p>
              <p className="text-xs text-muted/70">
                No inline preview available for video files.
              </p>
            </div>
          </div>
        )}

        {/* Unknown type */}
        {data.type === "unknown" && (
          <div className="flex h-full items-center justify-center text-muted">
            <div className="text-center">
              <p className="text-5xl mb-4">📄</p>
              <p className="text-lg font-medium mb-1">{data.name}</p>
              <p className="text-sm">{formatSize(data.size)}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

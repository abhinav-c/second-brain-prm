"use client";

import { useState, useRef, useCallback } from "react";

interface UploadPanelProps {
  onUploadComplete: () => void;
}

type UploadMode = "file" | "text" | "image";

interface Feedback {
  type: "success" | "error";
  message: string;
}

export default function UploadPanel({ onUploadComplete }: UploadPanelProps) {
  const [mode, setMode] = useState<UploadMode>("file");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [textContent, setTextContent] = useState("");
  const [textTitle, setTextTitle] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showFeedback = (type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  const uploadFiles = useCallback(
    async (files: FileList | File[]) => {
      setUploading(true);
      try {
        const formData = new FormData();
        for (const file of Array.from(files)) {
          formData.append("files", file);
        }

        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const data = await res.json();

        if (!res.ok) {
          showFeedback("error", data.error || "Upload failed");
          return;
        }

        showFeedback("success", `Uploaded ${data.count} file(s)`);
        onUploadComplete();
      } catch {
        showFeedback("error", "Upload failed — network error");
      } finally {
        setUploading(false);
      }
    },
    [onUploadComplete]
  );

  const uploadText = useCallback(async () => {
    if (!textContent.trim()) return;
    setUploading(true);
    try {
      const res = await fetch("/api/upload/text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textContent, title: textTitle || undefined }),
      });
      const data = await res.json();

      if (!res.ok) {
        showFeedback("error", data.error || "Save failed");
        return;
      }

      showFeedback("success", `Saved as ${data.saved}`);
      setTextContent("");
      setTextTitle("");
      onUploadComplete();
    } catch {
      showFeedback("error", "Save failed — network error");
    } finally {
      setUploading(false);
    }
  }, [textContent, textTitle, onUploadComplete]);

  const uploadImage = useCallback(
    async (file: File) => {
      setUploading(true);
      try {
        const formData = new FormData();
        formData.append("image", file);

        const res = await fetch("/api/upload/image", { method: "POST", body: formData });
        const data = await res.json();

        if (!res.ok) {
          showFeedback("error", data.error || "Image upload failed");
          return;
        }

        showFeedback("success", `Saved image as ${data.saved}`);
        onUploadComplete();
      } catch {
        showFeedback("error", "Image upload failed — network error");
      } finally {
        setUploading(false);
      }
    },
    [onUploadComplete]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      if (e.dataTransfer.files.length > 0) {
        if (mode === "image") {
          const file = e.dataTransfer.files[0];
          if (file.type.startsWith("image/")) {
            uploadImage(file);
          } else {
            showFeedback("error", "Dropped file is not an image");
          }
        } else {
          uploadFiles(e.dataTransfer.files);
        }
      }
    },
    [mode, uploadFiles, uploadImage]
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) uploadImage(file);
          return;
        }
      }
    },
    [uploadImage]
  );

  return (
    <div className="flex flex-col h-full" onPaste={handlePaste}>
      {/* Mode tabs */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-2 sm:px-6">
        {(
          [
            { id: "file" as const, label: "📎 Files" },
            { id: "text" as const, label: "📝 Text" },
            { id: "image" as const, label: "🖼️ Image" },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
              mode === m.id
                ? "bg-accent text-white"
                : "text-muted hover:bg-border/50"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Feedback toast */}
      {feedback && (
        <div
          className={`mx-4 sm:mx-6 mt-3 rounded-lg px-4 py-2 text-sm font-medium ${
            feedback.type === "success"
              ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
              : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {/* File upload mode */}
        {mode === "file" && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 cursor-pointer transition-colors ${
              dragging
                ? "border-accent bg-accent/5"
                : "border-border hover:border-muted"
            }`}
          >
            <p className="text-4xl mb-4">{uploading ? "⏳" : "📎"}</p>
            <p className="text-lg font-medium mb-1">
              {uploading ? "Uploading..." : "Drop files here or click to browse"}
            </p>
            <p className="text-sm text-muted">
              Supports any file type. Files are saved to raw/ directory.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) uploadFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </div>
        )}

        {/* Text paste mode */}
        {mode === "text" && (
          <div className="max-w-2xl mx-auto space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">
                Title (optional)
              </label>
              <input
                type="text"
                value={textTitle}
                onChange={(e) => setTextTitle(e.target.value)}
                placeholder="my-notes"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">
                Content
              </label>
              <textarea
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                placeholder="Paste or type text content here..."
                rows={14}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-mono focus:border-accent focus:outline-none resize-y"
              />
            </div>
            <button
              onClick={uploadText}
              disabled={uploading || !textContent.trim()}
              className="rounded-lg bg-accent px-5 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? "Saving..." : "Save as .md"}
            </button>
          </div>
        )}

        {/* Image paste/drop mode */}
        {mode === "image" && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 transition-colors ${
              dragging
                ? "border-accent bg-accent/5"
                : "border-border"
            }`}
          >
            <p className="text-4xl mb-4">{uploading ? "⏳" : "🖼️"}</p>
            <p className="text-lg font-medium mb-1">
              {uploading ? "Uploading..." : "Drop an image here or paste from clipboard"}
            </p>
            <p className="text-sm text-muted">
              Supports PNG, JPEG, GIF, WebP. Use Ctrl+V to paste from clipboard.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

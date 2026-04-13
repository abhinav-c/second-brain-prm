"use client";

import { useState, useEffect } from "react";

interface RawFileEntry {
  name: string;
  path: string;
  type: "file" | "directory";
  size?: number;
  modified?: string;
  extension?: string;
  children?: RawFileEntry[];
}

interface RawBrowserProps {
  refreshKey: number;
  selectedPath: string | null;
  onSelectFile: (path: string) => void;
}

const FILE_ICONS: Record<string, string> = {
  ".md": "📄",
  ".pptx": "📊",
  ".docx": "📝",
  ".xlsx": "📈",
  ".pdf": "📕",
  ".mp4": "🎬",
  ".png": "🖼️",
  ".jpg": "🖼️",
  ".jpeg": "🖼️",
  ".gif": "🖼️",
  ".webp": "🖼️",
  ".txt": "📄",
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileTree({
  entries,
  depth = 0,
  selectedPath,
  onSelectFile,
}: {
  entries: RawFileEntry[];
  depth?: number;
  selectedPath: string | null;
  onSelectFile: (path: string) => void;
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const toggle = (path: string) => {
    setCollapsed((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  return (
    <div>
      {entries.map((entry) => {
        const isDir = entry.type === "directory";
        const isOpen = !collapsed[entry.path];
        const isSelected = entry.path === selectedPath;
        const icon = isDir
          ? isOpen
            ? "📂"
            : "📁"
          : FILE_ICONS[entry.extension || ""] || "📄";

        return (
          <div key={entry.path}>
            <div
              className={`flex items-center gap-2 rounded px-2 py-1.5 text-sm cursor-pointer transition-colors ${
                isSelected
                  ? "bg-accent text-white"
                  : isDir
                  ? "hover:bg-border/50 font-medium"
                  : "text-foreground/80 hover:bg-border/50"
              }`}
              style={{ paddingLeft: `${depth * 16 + 8}px` }}
              onClick={() => {
                if (isDir) {
                  toggle(entry.path);
                } else {
                  onSelectFile(entry.path);
                }
              }}
            >
              <span className="text-base shrink-0">{icon}</span>
              <span className="truncate flex-1">{entry.name}</span>
              {entry.size !== undefined && (
                <span className={`text-xs shrink-0 ${isSelected ? "text-white/70" : "text-muted"}`}>
                  {formatSize(entry.size)}
                </span>
              )}
            </div>
            {isDir && isOpen && entry.children && (
              <FileTree
                entries={entry.children}
                depth={depth + 1}
                selectedPath={selectedPath}
                onSelectFile={onSelectFile}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function RawBrowser({ refreshKey, selectedPath, onSelectFile }: RawBrowserProps) {
  const [tree, setTree] = useState<RawFileEntry[]>([]);
  const [totalFiles, setTotalFiles] = useState(0);
  const [totalSize, setTotalSize] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch("/api/raw")
      .then((r) => r.json())
      .then((data) => {
        setTree(data.tree);
        setTotalFiles(data.totalFiles);
        setTotalSize(data.totalSize);
      })
      .finally(() => setLoading(false));
  }, [refreshKey]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-muted">
        Loading file tree...
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted uppercase tracking-wide">
          Raw Sources
        </h2>
        <span className="text-xs text-muted">
          {totalFiles} files · {formatSize(totalSize)}
        </span>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {tree.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-muted text-sm">
            No files in raw/
          </div>
        ) : (
          <FileTree entries={tree} selectedPath={selectedPath} onSelectFile={onSelectFile} />
        )}
      </div>
    </div>
  );
}

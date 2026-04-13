"use client";

interface WikiIndexEntry {
  slug: string;
  title: string;
  description: string;
}

interface WikiSidebarProps {
  entries: WikiIndexEntry[];
  activeSlug: string | null;
  onSelect: (slug: string) => void;
}

export default function WikiSidebar({
  entries,
  activeSlug,
  onSelect,
}: WikiSidebarProps) {
  return (
    <aside className="flex flex-col h-full overflow-hidden">
      <div className="px-4 py-3 border-b border-border shrink-0">
        <h2 className="text-sm font-semibold text-muted uppercase tracking-wide">
          Wiki Topics
        </h2>
      </div>
      <nav className="flex-1 overflow-y-auto p-2">
        {entries.map((entry) => (
          <button
            key={entry.slug}
            onClick={() => onSelect(entry.slug)}
            className={`w-full text-left rounded-lg px-3 py-2.5 mb-0.5 transition-colors ${
              activeSlug === entry.slug
                ? "bg-accent text-white"
                : "hover:bg-border/50"
            }`}
          >
            <div className="text-sm font-medium truncate">{entry.title}</div>
            <div
              className={`text-xs mt-0.5 truncate ${
                activeSlug === entry.slug ? "text-white/70" : "text-muted"
              }`}
            >
              {entry.description}
            </div>
          </button>
        ))}
      </nav>
    </aside>
  );
}

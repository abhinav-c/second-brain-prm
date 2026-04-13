"use client";

import { useState, useEffect, useCallback } from "react";
import WikiSidebar from "@/components/WikiSidebar";
import WikiViewer from "@/components/WikiViewer";
import WikiGraph from "@/components/WikiGraph";
import UploadPanel from "@/components/UploadPanel";
import RawBrowser from "@/components/RawBrowser";
import RawPreview from "@/components/RawPreview";
import AskPanel from "@/components/AskPanel";

type Tab = "wiki" | "upload" | "ask";

interface WikiEntry {
  slug: string;
  title: string;
  description: string;
}

interface WikiLink {
  source: string;
  target: string;
}

interface WikiArticle {
  slug: string;
  content: string;
  links: string[];
}

const tabs: { id: Tab; label: string; icon: string; shortcut?: string }[] = [
  { id: "wiki", label: "Wiki", icon: "📚" },
  { id: "upload", label: "Upload", icon: "📤", shortcut: "Ctrl+U" },
  { id: "ask", label: "Ask", icon: "💬", shortcut: "Ctrl+K" },
];

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>("wiki");
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Wiki state
  const [wikiEntries, setWikiEntries] = useState<WikiEntry[]>([]);
  const [wikiLinks, setWikiLinks] = useState<WikiLink[]>([]);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [article, setArticle] = useState<WikiArticle | null>(null);
  const [wikiView, setWikiView] = useState<"article" | "graph">("article");
  const [wikiLoading, setWikiLoading] = useState(false);

  // Upload state
  const [rawRefreshKey, setRawRefreshKey] = useState(0);
  const [selectedRawFile, setSelectedRawFile] = useState<string | null>(null);
  const [uploadView, setUploadView] = useState<"preview" | "upload">("upload");
  const refreshRawBrowser = useCallback(() => {
    setRawRefreshKey((k) => k + 1);
  }, []);

  // Persist dark mode preference
  useEffect(() => {
    const saved = localStorage.getItem("sb-dark-mode");
    if (saved === "true") setDarkMode(true);
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("sb-dark-mode", String(darkMode));
  }, [darkMode]);

  // Close sidebar on tab change
  useEffect(() => {
    setSidebarOpen(false);
  }, [activeTab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === "k") {
        e.preventDefault();
        setActiveTab("ask");
      }
      if (e.ctrlKey && e.key === "u") {
        e.preventDefault();
        setActiveTab("upload");
      }
      if (e.key === "Escape") {
        setSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Load wiki index on mount
  useEffect(() => {
    fetch("/api/wiki")
      .then((r) => r.json())
      .then((data) => {
        setWikiEntries(data.entries);
        setWikiLinks(data.links);
        if (data.entries.length > 0 && !activeSlug) {
          selectWikiArticle(data.entries[0].slug);
        }
      });
  }, []);

  const selectWikiArticle = useCallback((slug: string) => {
    setActiveSlug(slug);
    setWikiLoading(true);
    setSidebarOpen(false);
    fetch(`/api/wiki/${slug}`)
      .then((r) => r.json())
      .then((data) => {
        setArticle(data);
        setWikiView("article");
      })
      .finally(() => setWikiLoading(false));
  }, []);

  return (
    <div className="flex h-full flex-col bg-background text-foreground transition-colors duration-200">
      {/* Top Nav */}
      <header className="flex items-center justify-between border-b border-border px-3 py-2 sm:px-6 sm:py-3">
        <div className="flex items-center gap-2">
          {/* Mobile sidebar toggle */}
          {(activeTab === "wiki" || activeTab === "upload") && (
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="rounded-lg p-2 text-muted hover:bg-border/50 transition-colors md:hidden"
              aria-label="Toggle sidebar"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d={sidebarOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
              </svg>
            </button>
          )}
          <span className="text-lg font-bold sm:text-xl">🧠 Second Brain</span>
        </div>
        <div className="flex items-center gap-0.5 sm:gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              title={tab.shortcut}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors sm:gap-2 sm:px-4 sm:py-2 sm:text-sm ${
                activeTab === tab.id
                  ? "bg-accent text-white"
                  : "text-muted hover:bg-border/50"
              }`}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="rounded-lg p-2 text-sm text-muted hover:bg-border/50 transition-colors sm:px-3"
          aria-label="Toggle dark mode"
        >
          <span className="sm:hidden">{darkMode ? "☀️" : "🌙"}</span>
          <span className="hidden sm:inline">{darkMode ? "☀️ Light" : "🌙 Dark"}</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="relative flex-1 overflow-hidden">
        {/* --- WIKI TAB --- */}
        {activeTab === "wiki" && (
          <div className="flex h-full">
            {/* Mobile sidebar overlay */}
            {sidebarOpen && (
              <div
                className="fixed inset-0 z-20 bg-black/40 md:hidden"
                onClick={() => setSidebarOpen(false)}
              />
            )}
            {/* Sidebar: always visible on md+, drawer on mobile */}
            <div
              className={`fixed inset-y-0 left-0 z-30 w-72 transform bg-sidebar-bg border-r border-border transition-transform duration-200 ease-in-out md:relative md:translate-x-0 md:z-auto ${
                sidebarOpen ? "translate-x-0" : "-translate-x-full"
              }`}
              style={{ top: "var(--header-h, 0px)" }}
            >
              <WikiSidebar
                entries={wikiEntries}
                activeSlug={activeSlug}
                onSelect={selectWikiArticle}
              />
            </div>

            <div className="flex flex-1 flex-col overflow-hidden">
              {/* Sub-nav: Article / Graph toggle */}
              <div className="flex items-center gap-2 border-b border-border px-4 py-2 sm:px-6">
                <button
                  onClick={() => setWikiView("article")}
                  className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                    wikiView === "article"
                      ? "bg-accent text-white"
                      : "text-muted hover:bg-border/50"
                  }`}
                >
                  📄 Article
                </button>
                <button
                  onClick={() => setWikiView("graph")}
                  className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                    wikiView === "graph"
                      ? "bg-accent text-white"
                      : "text-muted hover:bg-border/50"
                  }`}
                >
                  🕸️ Graph
                </button>
                {activeSlug && (
                  <span className="ml-auto text-xs text-muted hidden sm:inline truncate max-w-48">
                    {activeSlug}
                  </span>
                )}
              </div>

              {wikiView === "article" && (
                <>
                  {wikiLoading ? (
                    <div className="flex flex-1 items-center justify-center text-muted">
                      <div className="flex items-center gap-2">
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Loading...
                      </div>
                    </div>
                  ) : article ? (
                    <WikiViewer
                      slug={article.slug}
                      content={article.content}
                      links={article.links}
                      onNavigate={selectWikiArticle}
                    />
                  ) : (
                    <div className="flex flex-1 items-center justify-center text-muted">
                      Select a topic from the sidebar
                    </div>
                  )}
                </>
              )}

              {wikiView === "graph" && (
                <WikiGraph
                  links={wikiLinks}
                  activeSlug={activeSlug}
                  onSelect={selectWikiArticle}
                />
              )}
            </div>
          </div>
        )}

        {/* --- UPLOAD TAB --- */}
        {activeTab === "upload" && (
          <div className="flex h-full">
            {/* Mobile sidebar overlay */}
            {sidebarOpen && (
              <div
                className="fixed inset-0 z-20 bg-black/40 md:hidden"
                onClick={() => setSidebarOpen(false)}
              />
            )}
            {/* Raw browser: always visible on md+, drawer on mobile */}
            <div
              className={`fixed inset-y-0 left-0 z-30 w-72 transform bg-sidebar-bg border-r border-border transition-transform duration-200 ease-in-out md:relative md:translate-x-0 md:z-auto ${
                sidebarOpen ? "translate-x-0" : "-translate-x-full"
              }`}
              style={{ top: "var(--header-h, 0px)" }}
            >
              <RawBrowser
                refreshKey={rawRefreshKey}
                selectedPath={selectedRawFile}
                onSelectFile={(p) => {
                  setSelectedRawFile(p);
                  setUploadView("preview");
                  setSidebarOpen(false);
                }}
              />
            </div>
            <div className="flex flex-1 flex-col overflow-hidden">
              {/* Sub-nav: Preview / Upload toggle */}
              <div className="flex items-center gap-2 border-b border-border px-4 py-2 sm:px-6">
                <button
                  onClick={() => setUploadView("preview")}
                  className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                    uploadView === "preview"
                      ? "bg-accent text-white"
                      : "text-muted hover:bg-border/50"
                  }`}
                >
                  👁️ Preview
                </button>
                <button
                  onClick={() => setUploadView("upload")}
                  className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                    uploadView === "upload"
                      ? "bg-accent text-white"
                      : "text-muted hover:bg-border/50"
                  }`}
                >
                  📤 Upload
                </button>
                {selectedRawFile && uploadView === "preview" && (
                  <span className="ml-auto text-xs text-muted hidden sm:inline truncate max-w-48">
                    {selectedRawFile}
                  </span>
                )}
              </div>

              {uploadView === "preview" ? (
                <RawPreview filePath={selectedRawFile} />
              ) : (
                <UploadPanel onUploadComplete={refreshRawBrowser} />
              )}
            </div>
          </div>
        )}

        {/* --- ASK TAB --- */}
        {activeTab === "ask" && (
          <AskPanel
            onNavigateWiki={(slug) => {
              selectWikiArticle(slug);
              setActiveTab("wiki");
            }}
          />
        )}
      </main>
    </div>
  );
}

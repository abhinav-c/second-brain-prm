import fs from "fs";
import path from "path";

const WIKI_DIR = path.join(process.cwd(), "..", "wiki");

export interface WikiEntry {
  slug: string;
  title: string;
  summary: string;
}

export interface WikiLink {
  source: string;
  target: string;
}

export function getWikiDir(): string {
  return WIKI_DIR;
}

export function listWikiFiles(): string[] {
  return fs
    .readdirSync(WIKI_DIR)
    .filter((f) => f.endsWith(".md") && f !== "INDEX.md");
}

export function readWikiFile(slug: string): string | null {
  const safeName = slug.replace(/[^a-z0-9\-]/gi, "");
  const filePath = path.join(WIKI_DIR, `${safeName}.md`);
  if (!fs.existsSync(filePath)) return null;
  return fs.readFileSync(filePath, "utf-8");
}

export function getWikiEntries(): WikiEntry[] {
  const files = listWikiFiles();
  return files.map((file) => {
    const slug = file.replace(/\.md$/, "");
    const content = fs.readFileSync(path.join(WIKI_DIR, file), "utf-8");
    const lines = content.split("\n").filter((l) => l.trim().length > 0);
    const title = (lines[0] || slug).replace(/^#+\s*/, "");
    const summary =
      lines.find((l, i) => i > 0 && !l.startsWith("#")) || "";
    return { slug, title, summary: summary.slice(0, 200) };
  });
}

export function parseWikiLinks(content: string): string[] {
  const matches = content.matchAll(/\[\[([^\]]+)\]\]/g);
  return [...new Set([...matches].map((m) => m[1]))];
}

export function getAllWikiLinks(): WikiLink[] {
  const files = listWikiFiles();
  const links: WikiLink[] = [];
  for (const file of files) {
    const slug = file.replace(/\.md$/, "");
    const content = fs.readFileSync(path.join(WIKI_DIR, file), "utf-8");
    const targets = parseWikiLinks(content);
    for (const target of targets) {
      links.push({ source: slug, target });
    }
  }
  return links;
}

export function getIndexEntries(): { slug: string; description: string }[] {
  const indexPath = path.join(WIKI_DIR, "INDEX.md");
  if (!fs.existsSync(indexPath)) return [];
  const content = fs.readFileSync(indexPath, "utf-8");
  const entries: { slug: string; description: string }[] = [];
  const lines = content.split("\n");
  for (const line of lines) {
    const match = line.match(
      /\|\s*\[\[([^\]]+)\]\]\s*\|\s*(.+?)\s*\|/
    );
    if (match) {
      entries.push({ slug: match[1], description: match[2] });
    }
  }
  return entries;
}

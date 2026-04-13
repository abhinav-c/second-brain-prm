import fs from "fs";
import path from "path";

const RAW_DIR = path.join(process.cwd(), "..", "raw");

export function getRawDir(): string {
  return RAW_DIR;
}

export function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function generateTimestampName(ext: string): string {
  const now = new Date();
  const ts = now.toISOString().replace(/[:.]/g, "-").slice(0, 19);
  return `${ts}${ext}`;
}

export function saveFile(fileName: string, data: Buffer, subDir?: string): string {
  const targetDir = subDir ? path.join(RAW_DIR, subDir) : RAW_DIR;
  ensureDir(targetDir);

  // Sanitize filename: keep alphanumeric, dash, underscore, dot, space
  const safeName = fileName.replace(/[^a-zA-Z0-9\-_. ()]/g, "_");
  const filePath = path.join(targetDir, safeName);

  // Prevent overwriting by appending counter
  let finalPath = filePath;
  let counter = 1;
  while (fs.existsSync(finalPath)) {
    const ext = path.extname(safeName);
    const base = path.basename(safeName, ext);
    finalPath = path.join(targetDir, `${base} (${counter})${ext}`);
    counter++;
  }

  fs.writeFileSync(finalPath, data);
  return path.relative(RAW_DIR, finalPath).replace(/\\/g, "/");
}

export interface RawFileEntry {
  name: string;
  path: string;
  type: "file" | "directory";
  size?: number;
  modified?: string;
  extension?: string;
  children?: RawFileEntry[];
}

export function listRawFiles(dir: string = RAW_DIR, relBase: string = ""): RawFileEntry[] {
  if (!fs.existsSync(dir)) return [];

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const result: RawFileEntry[] = [];

  for (const entry of entries) {
    const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      const children = listRawFiles(fullPath, relPath);
      result.push({
        name: entry.name,
        path: relPath,
        type: "directory",
        children,
      });
    } else {
      const stat = fs.statSync(fullPath);
      result.push({
        name: entry.name,
        path: relPath,
        type: "file",
        size: stat.size,
        modified: stat.mtime.toISOString(),
        extension: path.extname(entry.name).toLowerCase(),
      });
    }
  }

  // Sort: directories first, then alphabetical
  result.sort((a, b) => {
    if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return result;
}

import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getRawDir } from "@/lib/upload";

export async function GET(request: NextRequest) {
  const filePath = request.nextUrl.searchParams.get("path");
  if (!filePath) {
    return NextResponse.json({ error: "No path provided" }, { status: 400 });
  }

  // Sanitize: prevent path traversal
  const normalized = path.normalize(filePath).replace(/\\/g, "/");
  if (normalized.includes("..") || path.isAbsolute(normalized)) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  const fullPath = path.join(getRawDir(), normalized);

  // Verify it's still inside raw/
  if (!fullPath.startsWith(getRawDir())) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const ext = path.extname(fullPath).toLowerCase();
  const stat = fs.statSync(fullPath);

  // Text-based files: return content as text
  const textExts = [".md", ".txt", ".csv", ".json", ".xml", ".html", ".yml", ".yaml"];
  if (textExts.includes(ext)) {
    const content = fs.readFileSync(fullPath, "utf-8");
    return NextResponse.json({
      type: "text",
      name: path.basename(fullPath),
      extension: ext,
      size: stat.size,
      modified: stat.mtime.toISOString(),
      content,
    });
  }

  // Image files: return as base64 data URL
  const imageExts = [".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"];
  if (imageExts.includes(ext)) {
    const buffer = fs.readFileSync(fullPath);
    const mimeMap: Record<string, string> = {
      ".png": "image/png",
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".gif": "image/gif",
      ".webp": "image/webp",
      ".svg": "image/svg+xml",
    };
    const mime = mimeMap[ext] || "application/octet-stream";
    const base64 = buffer.toString("base64");
    return NextResponse.json({
      type: "image",
      name: path.basename(fullPath),
      extension: ext,
      size: stat.size,
      modified: stat.mtime.toISOString(),
      dataUrl: `data:${mime};base64,${base64}`,
    });
  }

  // Spreadsheet files: return metadata only
  const officeExts = [".pptx", ".docx", ".xlsx", ".pdf"];
  if (officeExts.includes(ext)) {
    return NextResponse.json({
      type: "office",
      name: path.basename(fullPath),
      extension: ext,
      size: stat.size,
      modified: stat.mtime.toISOString(),
    });
  }

  // Video files: metadata only
  const videoExts = [".mp4", ".webm", ".mov", ".avi"];
  if (videoExts.includes(ext)) {
    return NextResponse.json({
      type: "video",
      name: path.basename(fullPath),
      extension: ext,
      size: stat.size,
      modified: stat.mtime.toISOString(),
    });
  }

  // Fallback: metadata only
  return NextResponse.json({
    type: "unknown",
    name: path.basename(fullPath),
    extension: ext,
    size: stat.size,
    modified: stat.mtime.toISOString(),
  });
}

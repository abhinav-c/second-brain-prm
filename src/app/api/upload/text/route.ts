import { NextRequest, NextResponse } from "next/server";
import { saveFile, generateTimestampName } from "@/lib/upload";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text, title } = body as { text?: string; title?: string };

    if (!text || text.trim().length === 0) {
      return NextResponse.json({ error: "No text provided" }, { status: 400 });
    }

    // Limit text size to 1MB
    if (text.length > 1024 * 1024) {
      return NextResponse.json({ error: "Text exceeds 1MB limit" }, { status: 400 });
    }

    const fileName = title
      ? `${title.replace(/[^a-zA-Z0-9\-_ ]/g, "").slice(0, 80)}.md`
      : generateTimestampName(".md");

    const buffer = Buffer.from(text, "utf-8");
    const relativePath = saveFile(fileName, buffer);

    return NextResponse.json({ saved: relativePath });
  } catch {
    return NextResponse.json({ error: "Save failed" }, { status: 500 });
  }
}

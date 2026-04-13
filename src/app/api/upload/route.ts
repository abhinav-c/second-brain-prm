import { NextRequest, NextResponse } from "next/server";
import { saveFile } from "@/lib/upload";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll("files");
    const subDir = formData.get("subDir") as string | null;

    if (files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    const saved: string[] = [];

    for (const file of files) {
      if (!(file instanceof File)) continue;

      // Validate file size (50MB max)
      if (file.size > 50 * 1024 * 1024) {
        return NextResponse.json(
          { error: `File ${file.name} exceeds 50MB limit` },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const relativePath = saveFile(file.name, buffer, subDir || undefined);
      saved.push(relativePath);
    }

    return NextResponse.json({ saved, count: saved.length });
  } catch {
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}

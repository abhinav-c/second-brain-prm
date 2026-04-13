import { NextRequest, NextResponse } from "next/server";
import { saveFile, generateTimestampName } from "@/lib/upload";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("image") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    // Validate file size (20MB max for images)
    if (file.size > 20 * 1024 * 1024) {
      return NextResponse.json({ error: "Image exceeds 20MB limit" }, { status: 400 });
    }

    // Validate image type
    const allowedTypes = ["image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: `Unsupported image type: ${file.type}` },
        { status: 400 }
      );
    }

    const ext = file.name.includes(".")
      ? `.${file.name.split(".").pop()}`
      : `.${file.type.split("/")[1]}`;

    const fileName = generateTimestampName(ext);
    const buffer = Buffer.from(await file.arrayBuffer());
    const relativePath = saveFile(fileName, buffer);

    return NextResponse.json({ saved: relativePath });
  } catch {
    return NextResponse.json({ error: "Image upload failed" }, { status: 500 });
  }
}

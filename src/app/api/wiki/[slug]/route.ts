import { NextResponse } from "next/server";
import { readWikiFile, parseWikiLinks } from "@/lib/wiki";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const content = readWikiFile(slug);
  if (!content) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const links = parseWikiLinks(content);
  return NextResponse.json({ slug, content, links });
}

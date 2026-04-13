import { NextResponse } from "next/server";
import { getIndexEntries, getWikiEntries, getAllWikiLinks } from "@/lib/wiki";

export async function GET() {
  const entries = getWikiEntries();
  const index = getIndexEntries();
  const links = getAllWikiLinks();

  // Merge index descriptions into entries
  const merged = entries.map((e) => {
    const idx = index.find((i) => i.slug === e.slug);
    return {
      ...e,
      description: idx?.description || e.summary,
    };
  });

  return NextResponse.json({ entries: merged, links });
}

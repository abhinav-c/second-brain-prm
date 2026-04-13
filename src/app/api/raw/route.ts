import { NextResponse } from "next/server";
import { listRawFiles } from "@/lib/upload";

export async function GET() {
  const tree = listRawFiles();

  // Count stats
  let totalFiles = 0;
  let totalSize = 0;
  const countFiles = (entries: typeof tree) => {
    for (const entry of entries) {
      if (entry.type === "file") {
        totalFiles++;
        totalSize += entry.size || 0;
      }
      if (entry.children) countFiles(entry.children);
    }
  };
  countFiles(tree);

  return NextResponse.json({ tree, totalFiles, totalSize });
}

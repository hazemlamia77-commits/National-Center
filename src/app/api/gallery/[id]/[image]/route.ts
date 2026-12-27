import { NextRequest, NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { query } from "@/lib/db";
import { uploadPath } from "@/lib/uploads";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; image: string }> },
) {
  try {
    const { id, image } = await params;
    if (!/^[a-f0-9-]{36}$/.test(id) || !["before", "after"].includes(image))
      return new NextResponse(null, { status: 404 });
    const result = await query<{ before_file: string; after_file: string }>(
      "SELECT before_file,after_file FROM gallery_items WHERE id=$1 AND published=TRUE AND consent_reference<>''",
      [id],
    );
    if (!result.rows.length) return new NextResponse(null, { status: 404 });
    const buffer = await readFile(
      uploadPath(
        image === "before"
          ? result.rows[0].before_file
          : result.rows[0].after_file,
      ),
    );
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}

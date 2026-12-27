import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import { z } from "zod";
import { query, transaction } from "@/lib/db";
import {
  readJson,
  apiError,
  assertJson,
  assertSameOrigin,
  audit,
  managementRoles,
  requireUser,
  AppError,
} from "@/lib/security";
import { savePrivateImage, uploadPath } from "@/lib/uploads";
import { id } from "@/lib/validation";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await requireUser(managementRoles);
    const result = await query(
      "SELECT id,title,caption,consent_reference,published,created_at::text FROM gallery_items ORDER BY created_at DESC",
    );
    return NextResponse.json(
      { items: result.rows },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
export async function POST(request: NextRequest) {
  let before: string | undefined, after: string | undefined;
  try {
    assertSameOrigin(request);
    const user = await requireUser(managementRoles);
    const length = Number(request.headers.get("content-length") || 0);
    if (!length || length > 18 * 1024 * 1024)
      throw new AppError(413, "حجم الصور أكبر من المسموح.");
    const form = await request.formData();
    const data = z
      .object({
        title: z.string().trim().min(2).max(120),
        caption: z.string().trim().max(1000),
        consentReference: z.string().trim().min(3).max(200),
        consentConfirmed: z.literal("true"),
      })
      .parse({
        title: form.get("title"),
        caption: form.get("caption") || "",
        consentReference: form.get("consentReference"),
        consentConfirmed: form.get("consentConfirmed"),
      });
    before = await savePrivateImage(form.get("before"));
    after = await savePrivateImage(form.get("after"));
    const itemId = randomUUID();
    await transaction(async (q) => {
      await q(
        "INSERT INTO gallery_items (id,title,caption,before_file,after_file,consent_reference) VALUES ($1,$2,$3,$4,$5,$6)",
        [
          itemId,
          data.title,
          data.caption,
          before,
          after,
          data.consentReference,
        ],
      );
      await q(
        "INSERT INTO activity_logs (id,actor_id,action,target_type,target_id) VALUES ($1,$2,$3,$4,$5)",
        [randomUUID(), user.id, "create", "gallery_item", itemId],
      );
    });
    return NextResponse.json({ id: itemId }, { status: 201 });
  } catch (error) {
    if (before) await unlink(uploadPath(before)).catch(() => {});
    if (after) await unlink(uploadPath(after)).catch(() => {});
    return apiError(error);
  }
}
export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    assertJson(request);
    const user = await requireUser(managementRoles);
    const data = z
      .object({ id, published: z.boolean() })
      .parse(await readJson(request));
    const result = await query(
      "UPDATE gallery_items SET published=$1 WHERE id=$2 AND consent_reference<>'' RETURNING id",
      [data.published, data.id],
    );
    if (!result.rows.length)
      throw new AppError(404, "الحالة غير موجودة أو بلا موافقة.");
    await audit(
      user.id,
      data.published ? "publish" : "unpublish",
      "gallery_item",
      data.id,
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
export async function DELETE(request: NextRequest) {
  try {
    assertSameOrigin(request);
    assertJson(request);
    const user = await requireUser(managementRoles);
    const data = z.object({ id }).parse(await readJson(request));
    // Revoke public access first. If physical removal fails, keep the unpublished
    // database record so an administrator can retry instead of orphaning files.
    const result = await query<{ before_file: string; after_file: string }>(
      "UPDATE gallery_items SET published=FALSE WHERE id=$1 RETURNING before_file,after_file",
      [data.id],
    );
    if (!result.rows.length) throw new AppError(404, "الحالة غير موجودة.");
    await audit(user.id, "unpublish_for_deletion", "gallery_item", data.id);
    const remove = async (name: string) => {
      try {
        await unlink(uploadPath(name));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT")
          throw new AppError(
            503,
            "أُخفيت الحالة، لكن تعذر حذف ملفاتها. يرجى إعادة المحاولة.",
          );
      }
    };
    await Promise.all([
      remove(result.rows[0].before_file),
      remove(result.rows[0].after_file),
    ]);
    await transaction(async (q) => {
      await q("DELETE FROM gallery_items WHERE id=$1", [data.id]);
      await q(
        "INSERT INTO activity_logs (id,actor_id,action,target_type,target_id) VALUES ($1,$2,$3,$4,$5)",
        [randomUUID(), user.id, "delete", "gallery_item", data.id],
      );
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}

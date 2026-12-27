import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { query } from "@/lib/db";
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
import { id } from "@/lib/validation";
const create = z.object({
  quote: z.string().trim().min(5).max(1500),
  attribution: z.string().trim().min(1).max(80),
  consentReference: z.string().trim().min(3).max(200),
  consentConfirmed: z.literal(true),
});
const update = z.object({ id, published: z.boolean() });
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await requireUser(managementRoles);
    const result = await query(
      "SELECT id,quote,attribution,consent_reference,published,created_at::text FROM testimonials ORDER BY created_at DESC",
    );
    return NextResponse.json(
      { testimonials: result.rows },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    assertJson(request);
    const user = await requireUser(managementRoles);
    const data = create.parse(await readJson(request));
    const itemId = randomUUID();
    await query(
      "INSERT INTO testimonials (id,quote,attribution,consent_reference) VALUES ($1,$2,$3,$4)",
      [itemId, data.quote, data.attribution, data.consentReference],
    );
    await audit(user.id, "create", "testimonial", itemId);
    return NextResponse.json({ id: itemId }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    assertJson(request);
    const user = await requireUser(managementRoles);
    const data = update.parse(await readJson(request));
    const r = await query(
      "UPDATE testimonials SET published=$1 WHERE id=$2 AND consent_reference<>'' RETURNING id",
      [data.published, data.id],
    );
    if (!r.rows.length)
      throw new AppError(404, "الشهادة غير موجودة أو بلا موافقة.");
    await audit(
      user.id,
      data.published ? "publish" : "unpublish",
      "testimonial",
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
    const result = await query(
      "DELETE FROM testimonials WHERE id=$1 RETURNING id",
      [data.id],
    );
    if (!result.rows.length) throw new AppError(404, "الشهادة غير موجودة.");
    await audit(user.id, "delete", "testimonial", data.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}

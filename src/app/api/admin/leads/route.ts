import { NextRequest, NextResponse } from "next/server";
import { randomUUID, randomBytes } from "node:crypto";
import { z } from "zod";
import { query, transaction } from "@/lib/db";
import {
  readJson,
  apiError,
  assertJson,
  assertSameOrigin,
  audit,
  requireUser,
  AppError,
} from "@/lib/security";
import { date, id, leadStage, inquirySchema } from "@/lib/validation";
const updateSchema = z.object({
  id,
  stage: leadStage.optional(),
  priority: z.enum(["low", "normal", "high"]).optional(),
  assigneeId: id.nullable().optional(),
  internalNotes: z.string().max(4000).optional(),
  nextFollowup: date.nullable().optional(),
});
const activitySchema = z.object({
  leadId: id,
  type: z.enum(["call", "note", "whatsapp_opened"]),
  note: z.string().trim().max(1200).default(""),
});
const manualSchema = z.object({
  action: z.literal("create_manual"),
  fullName: inquirySchema.shape.fullName,
  phone: inquirySchema.shape.phone,
  contact: inquirySchema.shape.contact,
  city: inquirySchema.shape.city,
  country: inquirySchema.shape.country,
  source: z.enum(["facebook", "phone", "whatsapp", "walk_in", "other"]),
  consentConfirmed: z.literal(true),
});
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await requireUser();
    const [leads, staff] = await Promise.all([
      query(
        `SELECT l.id,l.reference,l.patient_id,l.service,l.inquiry_type,l.preferred_date::text,l.preferred_time,l.message,l.source,l.stage,l.priority,l.assignee_id,l.internal_notes,l.last_contact_at::text,l.next_followup::text,l.created_at::text,p.full_name,p.phone,p.city,p.country,p.preferred_contact,u.name AS assignee FROM leads l JOIN patients p ON p.id=l.patient_id LEFT JOIN users u ON u.id=l.assignee_id ORDER BY l.created_at DESC LIMIT 1000`,
      ),
      query("SELECT id,name,role FROM users WHERE active=TRUE ORDER BY name"),
    ]);
    return NextResponse.json(
      { leads: leads.rows, staff: staff.rows },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    assertJson(request);
    const user = await requireUser();
    const data = updateSchema.parse(await readJson(request));
    const fields: string[] = [];
    const values: unknown[] = [];
    const add = (column: string, value: unknown) => {
      values.push(value);
      fields.push(`${column}=$${values.length}`);
    };
    if (data.stage !== undefined) add("stage", data.stage);
    if (data.priority !== undefined) add("priority", data.priority);
    if (data.assigneeId !== undefined) add("assignee_id", data.assigneeId);
    if (data.internalNotes !== undefined)
      add("internal_notes", data.internalNotes);
    if (data.nextFollowup !== undefined)
      add("next_followup", data.nextFollowup);
    if (!fields.length) throw new AppError(400, "لا توجد تغييرات للحفظ.");
    values.push(data.id);
    const result = await query(
      `UPDATE leads SET ${fields.join(",")},updated_at=NOW() WHERE id=$${values.length} RETURNING id`,
      values,
    );
    if (!result.rows.length) throw new AppError(404, "الطلب غير موجود.");
    await audit(user.id, "update", "lead", data.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    assertJson(request);
    const user = await requireUser();
    const body = await readJson(request);
    if (
      body &&
      typeof body === "object" &&
      "action" in body &&
      body.action === "create_manual"
    ) {
      const manual = manualSchema.parse(body);
      const patientId = randomUUID(),
        leadId = randomUUID();
      const reference = `NE-${randomBytes(5).toString("hex").toUpperCase()}`;
      await transaction(async (q) => {
        await q(
          "INSERT INTO patients (id,full_name,phone,city,country,preferred_contact) VALUES ($1,$2,$3,$4,$5,$6)",
          [
            patientId,
            manual.fullName,
            manual.phone,
            manual.city,
            manual.country,
            manual.contact,
          ],
        );
        await q(
          "INSERT INTO leads (id,reference,patient_id,service,inquiry_type,source) VALUES ($1,$2,$3,$4,$5,$6)",
          [
            leadId,
            reference,
            patientId,
            "زراعة الشعر",
            "initial",
            manual.source,
          ],
        );
        await q(
          "INSERT INTO consent_records (id,patient_id,purpose,statement) VALUES ($1,$2,$3,$4)",
          [
            randomUUID(),
            patientId,
            "contact",
            "سجّل الموظف موافقة المراجع على استخدام بيانات التواصل للرد على استفساره.",
          ],
        );
      });
      await audit(user.id, "create", "lead", leadId);
      return NextResponse.json({ id: leadId, reference }, { status: 201 });
    }
    const data = activitySchema.parse(body);
    await transaction(async (q) => {
      const found = await q("SELECT id FROM leads WHERE id=$1", [data.leadId]);
      if (!found.rows.length) throw new AppError(404, "الطلب غير موجود.");
      await q(
        "INSERT INTO lead_activities (id,lead_id,actor_id,type,note) VALUES ($1,$2,$3,$4,$5)",
        [randomUUID(), data.leadId, user.id, data.type, data.note],
      );
      if (data.type === "call")
        await q(
          "UPDATE leads SET last_contact_at=NOW(),updated_at=NOW() WHERE id=$1",
          [data.leadId],
        );
    });
    await audit(user.id, "add_activity", "lead", data.leadId);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}

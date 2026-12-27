import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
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
import {
  appointmentStatus,
  appointmentType,
  date,
  id,
  time,
} from "@/lib/validation";
const create = z.object({
  patientId: id,
  leadId: id.nullable().optional(),
  providerId: id,
  date,
  time,
  type: appointmentType,
  notes: z.string().trim().max(2000).default(""),
});
const update = z.object({
  id,
  providerId: id.optional(),
  date: date.optional(),
  time: time.optional(),
  status: appointmentStatus.optional(),
  notes: z.string().max(2000).optional(),
  reminderStatus: z.enum(["not_sent", "sent"]).optional(),
});
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await requireUser();
    const [appointments, patients, staff] = await Promise.all([
      query(
        `SELECT a.id,a.patient_id,a.lead_id,a.provider_id,a.appointment_date::text,a.appointment_time,a.type,a.status,a.notes,a.reminder_status,p.full_name,p.phone,u.name AS provider FROM appointments a JOIN patients p ON p.id=a.patient_id JOIN users u ON u.id=a.provider_id ORDER BY a.appointment_date,a.appointment_time LIMIT 2000`,
      ),
      query(
        "SELECT p.id,p.full_name, (SELECT l.id FROM leads l WHERE l.patient_id=p.id ORDER BY l.created_at DESC LIMIT 1) AS lead_id FROM patients p ORDER BY p.full_name LIMIT 1000",
      ),
      query("SELECT id,name,role FROM users WHERE active=TRUE ORDER BY name"),
    ]);
    return NextResponse.json(
      {
        appointments: appointments.rows,
        patients: patients.rows,
        staff: staff.rows,
      },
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
    const user = await requireUser();
    const data = create.parse(await readJson(request));
    const appointmentId = randomUUID();
    await transaction(async (q) => {
      const provider = await q(
        "SELECT id FROM users WHERE id=$1 AND active=TRUE",
        [data.providerId],
      );
      if (!provider.rows.length) throw new AppError(400, "اختر موظفاً نشطاً.");
      if (data.leadId) {
        const lead = await q(
          "SELECT id FROM leads WHERE id=$1 AND patient_id=$2",
          [data.leadId, data.patientId],
        );
        if (!lead.rows.length)
          throw new AppError(400, "الطلب لا يتبع ملف المراجع.");
      }
      await q(
        `INSERT INTO appointments (id,patient_id,lead_id,provider_id,appointment_date,appointment_time,type,notes) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          appointmentId,
          data.patientId,
          data.leadId || null,
          data.providerId,
          data.date,
          data.time,
          data.type,
          data.notes,
        ],
      );
    });
    await audit(user.id, "create", "appointment", appointmentId);
    return NextResponse.json({ id: appointmentId }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    assertJson(request);
    const user = await requireUser();
    const data = update.parse(await readJson(request));
    const fields: string[] = [];
    const values: unknown[] = [];
    const add = (column: string, value: unknown) => {
      values.push(value);
      fields.push(`${column}=$${values.length}`);
    };
    if (data.providerId !== undefined) add("provider_id", data.providerId);
    if (data.date !== undefined) add("appointment_date", data.date);
    if (data.time !== undefined) add("appointment_time", data.time);
    if (data.status !== undefined) add("status", data.status);
    if (data.notes !== undefined) add("notes", data.notes);
    if (data.reminderStatus !== undefined)
      add("reminder_status", data.reminderStatus);
    if (!fields.length) throw new AppError(400, "لا توجد تغييرات للحفظ.");
    await transaction(async (q) => {
      if (data.providerId) {
        const p = await q("SELECT id FROM users WHERE id=$1 AND active=TRUE", [
          data.providerId,
        ]);
        if (!p.rows.length) throw new AppError(400, "اختر موظفاً نشطاً.");
      }
      values.push(data.id);
      const result = await q<{ lead_id: string | null }>(
        `UPDATE appointments SET ${fields.join(",")},updated_at=NOW() WHERE id=$${values.length} RETURNING lead_id`,
        values,
      );
      if (!result.rows.length) throw new AppError(404, "الموعد غير موجود.");
      if (
        result.rows[0].lead_id &&
        (data.status === "confirmed" || data.status === "completed")
      ) {
        await q("UPDATE leads SET stage=$1,updated_at=NOW() WHERE id=$2", [
          data.status === "confirmed" ? "scheduled" : "completed",
          result.rows[0].lead_id,
        ]);
      }
    });
    await audit(user.id, "update", "appointment", data.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}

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
import { date, id, time } from "@/lib/validation";
const create = z.object({
  patientId: id,
  leadId: id.nullable().optional(),
  assigneeId: id.nullable().optional(),
  date,
  time,
  notes: z.string().trim().max(2000).default(""),
});
const update = z.object({
  id,
  status: z.enum(["pending", "completed", "cancelled"]),
});
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await requireUser();
    const [followups, patients, staff] = await Promise.all([
      query(
        `SELECT f.id,f.patient_id,f.lead_id,f.assignee_id,f.due_date::text,f.due_time,f.notes,f.status,f.completed_at::text,p.full_name,u.name AS assignee FROM followups f JOIN patients p ON p.id=f.patient_id LEFT JOIN users u ON u.id=f.assignee_id ORDER BY f.due_date,f.due_time LIMIT 2000`,
      ),
      query(
        "SELECT p.id,p.full_name,(SELECT l.id FROM leads l WHERE l.patient_id=p.id ORDER BY l.created_at DESC LIMIT 1) AS lead_id FROM patients p ORDER BY p.full_name LIMIT 1000",
      ),
      query("SELECT id,name FROM users WHERE active=TRUE ORDER BY name"),
    ]);
    return NextResponse.json(
      { followups: followups.rows, patients: patients.rows, staff: staff.rows },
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
    const followupId = randomUUID();
    await transaction(async (q) => {
      if (data.leadId) {
        const lead = await q(
          "SELECT id FROM leads WHERE id=$1 AND patient_id=$2",
          [data.leadId, data.patientId],
        );
        if (!lead.rows.length)
          throw new AppError(400, "الطلب لا يتبع ملف المراجع.");
      }
      if (data.assigneeId) {
        const employee = await q(
          "SELECT id FROM users WHERE id=$1 AND active=TRUE",
          [data.assigneeId],
        );
        if (!employee.rows.length) throw new AppError(400, "اختر موظفاً نشطاً.");
      }
      await q(
        "INSERT INTO followups (id,patient_id,lead_id,assignee_id,due_date,due_time,notes) VALUES ($1,$2,$3,$4,$5,$6,$7)",
        [
          followupId,
          data.patientId,
          data.leadId || null,
          data.assigneeId || null,
          data.date,
          data.time,
          data.notes,
        ],
      );
      if (data.leadId)
        await q(
          "UPDATE leads SET next_followup=$1,updated_at=NOW() WHERE id=$2",
          [data.date, data.leadId],
        );
    });
    await audit(user.id, "create", "followup", followupId);
    return NextResponse.json({ id: followupId }, { status: 201 });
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
    const result = await query(
      `UPDATE followups SET status=$1,completed_at=CASE WHEN $1='completed' THEN NOW() ELSE NULL END WHERE id=$2 RETURNING id`,
      [data.status, data.id],
    );
    if (!result.rows.length) throw new AppError(404, "المتابعة غير موجودة.");
    await audit(user.id, "update", "followup", data.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}

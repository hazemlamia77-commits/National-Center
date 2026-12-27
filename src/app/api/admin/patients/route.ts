import { NextRequest, NextResponse } from "next/server";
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
import { id } from "@/lib/validation";
import { randomUUID } from "node:crypto";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const patientId = request.nextUrl.searchParams.get("id");
    if (!patientId) {
      const patients = await query(
        `SELECT p.id,p.full_name,p.phone,p.city,p.country,p.preferred_contact,p.created_at::text, COUNT(l.id)::int AS inquiry_count FROM patients p LEFT JOIN leads l ON l.patient_id=p.id GROUP BY p.id ORDER BY p.created_at DESC LIMIT 1000`,
      );
      return NextResponse.json(
        { patients: patients.rows },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    id.parse(patientId);
    const [patient, leads, appointments, followups, activities, consents] =
      await Promise.all([
        query(
          "SELECT id,full_name,phone,city,country,preferred_contact,created_at::text FROM patients WHERE id=$1",
          [patientId],
        ),
        query(
          "SELECT id,reference,service,stage,internal_notes,created_at::text FROM leads WHERE patient_id=$1 ORDER BY created_at DESC",
          [patientId],
        ),
        query(
          "SELECT id,appointment_date::text,appointment_time,status,type FROM appointments WHERE patient_id=$1 ORDER BY appointment_date DESC",
          [patientId],
        ),
        query(
          "SELECT id,due_date::text,due_time,notes,status FROM followups WHERE patient_id=$1 ORDER BY due_date DESC",
          [patientId],
        ),
        query(
          "SELECT a.type,a.note,a.created_at::text,u.name AS actor FROM lead_activities a JOIN leads l ON l.id=a.lead_id LEFT JOIN users u ON u.id=a.actor_id WHERE l.patient_id=$1 ORDER BY a.created_at DESC",
          [patientId],
        ),
        query(
          "SELECT purpose,statement,recorded_at::text FROM consent_records WHERE patient_id=$1 ORDER BY recorded_at DESC",
          [patientId],
        ),
      ]);
    if (!patient.rows[0]) throw new AppError(404, "الملف غير موجود.");
    await audit(user.id, "read", "patient", patientId);
    return NextResponse.json(
      {
        patient: patient.rows[0],
        leads: leads.rows,
        appointments: appointments.rows,
        followups: followups.rows,
        activities: activities.rows,
        consents: consents.rows,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
export async function DELETE(request: NextRequest) {
  try {
    assertSameOrigin(request);
    assertJson(request);
    const user = await requireUser(["super_admin"]);
    const data = z
      .object({ id, confirm: z.literal("DELETE") })
      .parse(await readJson(request));
    await transaction(async (q) => {
      const found = await q("SELECT id FROM patients WHERE id=$1", [data.id]);
      if (!found.rows.length) throw new AppError(404, "الملف غير موجود.");
      await q(
        "INSERT INTO activity_logs (id,actor_id,action,target_type,target_id) VALUES ($1,$2,$3,$4,$5)",
        [randomUUID(), user.id, "delete", "patient", data.id],
      );
      await q("DELETE FROM patients WHERE id=$1", [data.id]);
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}

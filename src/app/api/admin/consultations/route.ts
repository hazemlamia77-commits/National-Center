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
} from "@/lib/security";
import { date, id } from "@/lib/validation";
const create = z.object({
  patientId: id,
  date,
  assessment: z.string().trim().max(8000),
  physicianNotes: z.string().trim().max(8000),
  nextSteps: z.string().trim().max(8000),
  followupRecommendations: z.string().trim().max(8000),
});
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const user = await requireUser(["medical"]);
    const [records, patients] = await Promise.all([
      query(
        `SELECT c.id,c.patient_id,c.consultation_date::text,c.assessment,c.physician_notes,c.next_steps,c.followup_recommendations,c.created_at::text,p.full_name,u.name AS practitioner FROM consultations c JOIN patients p ON p.id=c.patient_id JOIN users u ON u.id=c.practitioner_id ORDER BY c.consultation_date DESC LIMIT 1000`,
      ),
      query("SELECT id,full_name FROM patients ORDER BY full_name LIMIT 1000"),
    ]);
    await audit(user.id, "read", "clinical_records");
    return NextResponse.json(
      { records: records.rows, patients: patients.rows },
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
    const user = await requireUser(["medical"]);
    const data = create.parse(await readJson(request));
    const recordId = randomUUID();
    await transaction(async (q) => {
      await q(
        `INSERT INTO consultations (id,patient_id,practitioner_id,consultation_date,assessment,physician_notes,next_steps,followup_recommendations) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          recordId,
          data.patientId,
          user.id,
          data.date,
          data.assessment,
          data.physicianNotes,
          data.nextSteps,
          data.followupRecommendations,
        ],
      );
      await q(
        "INSERT INTO activity_logs (id,actor_id,action,target_type,target_id) VALUES ($1,$2,$3,$4,$5)",
        [randomUUID(), user.id, "create", "clinical_record", recordId],
      );
    });
    return NextResponse.json({ id: recordId }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}

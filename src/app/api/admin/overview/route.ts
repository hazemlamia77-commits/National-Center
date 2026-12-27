import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { apiError, requireUser } from "@/lib/security";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await requireUser();
    const [
      metrics,
      months,
      stages,
      statuses,
      sources,
      employees,
      followup,
      recent,
      upcoming,
    ] = await Promise.all([
      query(`SELECT
        (SELECT COUNT(*)::int FROM leads) AS inquiries,
        (SELECT COUNT(*)::int FROM leads WHERE stage='new') AS new_leads,
        (SELECT COUNT(*)::int FROM leads WHERE stage IN ('contacted','scheduled','completed','decision','converted')) AS contacted,
        (SELECT COUNT(*)::int FROM appointments) AS bookings,
        (SELECT COUNT(*)::int FROM appointments WHERE status='confirmed') AS confirmed,
        (SELECT COUNT(*)::int FROM appointments WHERE status='completed') AS completed,
        (SELECT COUNT(*)::int FROM followups WHERE status='pending') AS pending_followups,
        (SELECT COUNT(*)::int FROM appointments WHERE status='cancelled') AS cancelled,
        (SELECT COUNT(*)::int FROM leads WHERE stage='converted') AS converted,
        (SELECT COUNT(DISTINCT lead_id)::int FROM appointments WHERE status IN ('confirmed','completed') AND lead_id IS NOT NULL) AS appointment_converted`),
      query(
        `SELECT to_char(created_at,'YYYY-MM') AS month, COUNT(*)::int AS count FROM leads WHERE created_at>=date_trunc('month',NOW())-INTERVAL '5 months' GROUP BY 1 ORDER BY 1`,
      ),
      query(`SELECT stage,COUNT(*)::int AS count FROM leads GROUP BY stage`),
      query(
        `SELECT status,COUNT(*)::int AS count FROM appointments GROUP BY status`,
      ),
      query(`SELECT source,COUNT(*)::int AS count FROM leads GROUP BY source`),
      query(
        `SELECT u.name, COUNT(DISTINCT l.id)::int AS leads, COUNT(DISTINCT f.id) FILTER (WHERE f.status='completed')::int AS completed_followups FROM users u LEFT JOIN leads l ON l.assignee_id=u.id LEFT JOIN followups f ON f.assignee_id=u.id WHERE u.active=TRUE GROUP BY u.id,u.name ORDER BY leads DESC LIMIT 8`,
      ),
      query(
        `SELECT status,COUNT(*)::int AS count FROM followups GROUP BY status`,
      ),
      query(
        `SELECT l.id,l.reference,l.stage,l.created_at::text,p.full_name,p.phone FROM leads l JOIN patients p ON p.id=l.patient_id ORDER BY l.created_at DESC LIMIT 5`,
      ),
      query(
        `SELECT f.id,f.due_date::text,f.due_time,f.notes,p.full_name,u.name AS assignee FROM followups f JOIN patients p ON p.id=f.patient_id LEFT JOIN users u ON u.id=f.assignee_id WHERE f.status='pending' ORDER BY f.due_date,f.due_time LIMIT 5`,
      ),
    ]);
    return NextResponse.json(
      {
        metrics: metrics.rows[0],
        months: months.rows,
        stages: stages.rows,
        statuses: statuses.rows,
        sources: sources.rows,
        employees: employees.rows,
        followup: followup.rows,
        recent: recent.rows,
        upcoming: upcoming.rows,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}

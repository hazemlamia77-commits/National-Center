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
} from "@/lib/security";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await requireUser(["super_admin"]);
    const [settings, logs, notifications] = await Promise.all([
      query<{ key: string; value: string }>("SELECT key,value FROM settings"),
      query(
        "SELECT a.action,a.target_type,a.target_id,a.created_at::text,u.name AS actor FROM activity_logs a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.created_at DESC LIMIT 50",
      ),
      query(
        "SELECT status,COUNT(*)::int AS count FROM notification_outbox GROUP BY status",
      ),
    ]);
    return NextResponse.json(
      {
        settings: Object.fromEntries(
          settings.rows.map((row) => [row.key, row.value]),
        ),
        logs: logs.rows,
        notifications: notifications.rows,
        notificationConfigured: !!process.env.STAFF_NOTIFICATION_WEBHOOK_URL,
      },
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
    const user = await requireUser(["super_admin"]);
    const body = await readJson(request);
    const schema = z.union([
      z.object({ retentionReviewDays: z.number().int().min(30).max(3650) }),
      z.object({
        businessPhone: z.string().regex(/^\+[1-9]\d{7,14}$/),
        businessWhatsapp: z.string().regex(/^\+[1-9]\d{7,14}$/),
        confirmed: z.literal(true),
      }),
    ]);
    const data = schema.parse(body);
    if ("retentionReviewDays" in data)
      await query(
        "INSERT INTO settings (key,value) VALUES ('retention_review_days',$1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value,updated_at=NOW()",
        [String(data.retentionReviewDays)],
      );
    else
      await transaction(async (q) => {
        for (const [key, value] of [
          ["business_phone", data.businessPhone],
          ["business_whatsapp", data.businessWhatsapp],
        ])
          await q(
            "INSERT INTO settings (key,value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value,updated_at=NOW()",
            [key, value],
          );
      });
    await audit(user.id, "update", "settings");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}

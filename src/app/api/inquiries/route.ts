import { NextRequest, NextResponse } from "next/server";
import { randomUUID, randomBytes } from "node:crypto";
import { transaction, query } from "@/lib/db";
import {
  readJson,
  apiError,
  assertJson,
  assertSameOrigin,
  rateLimit,
  requestIp,
  AppError,
} from "@/lib/security";
import { inquirySchema } from "@/lib/validation";

export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    assertJson(request);
    await rateLimit(`inquiry:${requestIp(request)}`, 10, 60);
    const data = inquirySchema.parse(await readJson(request));
    const today = new Date().toISOString().slice(0, 10);
    if (data.date < today)
      throw new AppError(400, "يرجى اختيار تاريخ اليوم أو تاريخ لاحق.");
    const patientId = randomUUID(),
      leadId = randomUUID(),
      outboxId = randomUUID();
    const reference = `NE-${randomBytes(5).toString("hex").toUpperCase()}`;
    await transaction(async (q) => {
      await q(
        "INSERT INTO patients (id,full_name,phone,city,country,preferred_contact) VALUES ($1,$2,$3,$4,$5,$6)",
        [
          patientId,
          data.fullName,
          data.phone,
          data.city,
          data.country,
          data.contact,
        ],
      );
      await q(
        `INSERT INTO leads (id,reference,patient_id,service,inquiry_type,preferred_date,preferred_time,message,source)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'website')`,
        [
          leadId,
          reference,
          patientId,
          "زراعة الشعر",
          data.type,
          data.date,
          data.time,
          data.message,
        ],
      );
      await q(
        "INSERT INTO consent_records (id,patient_id,purpose,statement) VALUES ($1,$2,$3,$4)",
        [
          randomUUID(),
          patientId,
          "contact",
          "الموافقة على استخدام بيانات التواصل للرد على طلب الاستشارة.",
        ],
      );
      await q(
        "INSERT INTO notification_outbox (id,inquiry_reference,status) VALUES ($1,$2,$3)",
        [
          outboxId,
          reference,
          process.env.STAFF_NOTIFICATION_WEBHOOK_URL
            ? "pending"
            : "not_configured",
        ],
      );
    });
    const webhook = process.env.STAFF_NOTIFICATION_WEBHOOK_URL;
    if (webhook) {
      let status = "failed";
      try {
        const target = new URL(webhook);
        if (target.protocol !== "https:")
          throw new Error("Notification webhook must use HTTPS");
        // Deliberately contains no name, phone, message or other health information.
        const response = await fetch(target, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ event: "new_inquiry", reference }),
          signal: AbortSignal.timeout(3000),
        });
        if (response.ok) status = "sent";
      } catch {
        /* The saved inquiry is not lost if notification delivery fails. */
      }
      await query(
        "UPDATE notification_outbox SET status=$1,updated_at=NOW() WHERE id=$2",
        [status, outboxId],
      );
    }
    return NextResponse.json(
      {
        reference,
        message:
          "تم استلام طلبك. سيتواصل معك المركز لتأكيد الموعد، والوقت المطلوب غير مؤكد بعد.",
      },
      { status: 201 },
    );
  } catch (error) {
    return apiError(error);
  }
}

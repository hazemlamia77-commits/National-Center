import { NextRequest, NextResponse } from "next/server";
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
} from "@/lib/security";
const allowed = new Set([
  "hero_title_ar",
  "hero_description_ar",
  "about_title_ar",
  "about_description_ar",
  "hero_title_en",
  "hero_description_en",
  "about_title_en",
  "about_description_en",
  "service_description_ar",
  "service_description_en",
  "team_description_ar",
  "team_description_en",
  ...["ar", "en"].flatMap((lang) =>
    [1, 2, 3, 4].flatMap((index) => [
      `faq_question_${index}_${lang}`,
      `faq_answer_${index}_${lang}`,
    ]),
  ),
]);
const schema = z.object({
  content: z.record(z.string(), z.string().max(2000)),
});
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await requireUser(managementRoles);
    const data = await query<{ key: string; value: string }>(
      "SELECT key,value FROM website_content",
    );
    return NextResponse.json(
      {
        content: Object.fromEntries(
          data.rows.map((row) => [row.key, row.value]),
        ),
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
    const user = await requireUser(managementRoles);
    const { content } = schema.parse(await readJson(request));
    await transaction(async (q) => {
      for (const [key, value] of Object.entries(content)) {
        if (allowed.has(key))
          await q(
            "INSERT INTO website_content (key,value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value,updated_at=NOW()",
            [key, value.trim()],
          );
      }
    });
    await audit(user.id, "update", "website_content");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}

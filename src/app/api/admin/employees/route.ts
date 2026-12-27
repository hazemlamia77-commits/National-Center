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
import { hashPassword } from "@/lib/password";
import { id } from "@/lib/validation";
const create = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(200),
  password: z.string().min(12).max(200),
  role: z.enum(["super_admin", "manager", "receptionist", "sales", "medical"]),
});
const update = z.object({ id, active: z.boolean() });
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await requireUser(["super_admin"]);
    const rows = await query(
      "SELECT id,name,email,role,active,created_at::text FROM users ORDER BY created_at",
    );
    return NextResponse.json(
      { employees: rows.rows },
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
    const user = await requireUser(["super_admin"]);
    const data = create.parse(await readJson(request));
    const employeeId = randomUUID();
    await query(
      "INSERT INTO users (id,name,email,password_hash,role) VALUES ($1,$2,$3,$4,$5)",
      [
        employeeId,
        data.name,
        data.email.toLowerCase(),
        await hashPassword(data.password),
        data.role,
      ],
    );
    await audit(user.id, "create", "employee", employeeId);
    return NextResponse.json({ id: employeeId }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    assertJson(request);
    const user = await requireUser(["super_admin"]);
    const data = update.parse(await readJson(request));
    if (data.id === user.id && !data.active)
      throw new AppError(400, "لا يمكنك تعطيل حسابك الحالي.");
    await transaction(async (q) => {
      const result = await q(
        "UPDATE users SET active=$1 WHERE id=$2 RETURNING id",
        [data.active, data.id],
      );
      if (!result.rows.length) throw new AppError(404, "الحساب غير موجود.");
      if (!data.active)
        await q("DELETE FROM sessions WHERE user_id=$1", [data.id]);
    });
    await audit(
      user.id,
      data.active ? "activate" : "deactivate",
      "employee",
      data.id,
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}

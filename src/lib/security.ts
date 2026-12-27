import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { query } from "./db";
import { verifyPassword } from "./password";

export type Role =
  "super_admin" | "manager" | "receptionist" | "sales" | "medical";
export type User = { id: string; name: string; email: string; role: Role };
export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const staffRoles: Role[] = [
  "super_admin",
  "manager",
  "receptionist",
  "sales",
  "medical",
];
export const managementRoles: Role[] = ["super_admin", "manager"];
const COOKIE =
  process.env.NODE_ENV === "production" ? "__Host-nch_session" : "nch_session";
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const result = await query<User>(
    `SELECT u.id,u.name,u.email,u.role FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=$1 AND s.expires_at>NOW() AND u.active=TRUE`,
    [hash(token)],
  );
  return result.rows[0] || null;
}
export async function requireUser(roles: Role[] = staffRoles) {
  const user = await currentUser();
  if (!user) throw new AppError(401, "يرجى تسجيل الدخول أولاً.");
  if (!roles.includes(user.role))
    throw new AppError(403, "لا تملك صلاحية الوصول إلى هذا القسم.");
  return user;
}
export function assertSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = (
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    ""
  )
    .split(",")[0]
    .trim();
  try {
    const parsed = origin ? new URL(origin) : null;
    if (
      !parsed ||
      parsed.host !== host ||
      (process.env.NODE_ENV === "production" && parsed.protocol !== "https:")
    )
      throw new Error("origin");
  } catch {
    throw new AppError(403, "تعذر التحقق من مصدر الطلب.");
  }
}
export function assertJson(request: NextRequest, max = 30000) {
  if (!request.headers.get("content-type")?.includes("application/json"))
    throw new AppError(415, "نوع الطلب غير مدعوم.");
  if (Number(request.headers.get("content-length") || 0) > max)
    throw new AppError(413, "حجم الطلب أكبر من المسموح.");
}
export async function readJson(
  request: NextRequest,
  max = 30000,
): Promise<unknown> {
  if (!request.body) throw new AppError(400, "الطلب فارغ.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > max) {
      await reader.cancel();
      throw new AppError(413, "حجم الطلب أكبر من المسموح.");
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new AppError(400, "صيغة الطلب غير صالحة.");
  }
}
export function requestIp(request: NextRequest) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0] ||
    request.headers.get("x-real-ip") ||
    "unknown"
  )
    .trim()
    .slice(0, 80);
}
export async function rateLimit(key: string, max: number, minutes: number) {
  const bucket = hash(key);
  const result = await query<{ attempts: number }>(
    `INSERT INTO rate_limits (key,attempts,reset_at) VALUES ($1,1,NOW()+($2 * INTERVAL '1 minute'))
    ON CONFLICT (key) DO UPDATE SET attempts=CASE WHEN rate_limits.reset_at<NOW() THEN 1 ELSE rate_limits.attempts+1 END,
    reset_at=CASE WHEN rate_limits.reset_at<NOW() THEN NOW()+($2 * INTERVAL '1 minute') ELSE rate_limits.reset_at END RETURNING attempts`,
    [bucket, minutes],
  );
  if (Number(result.rows[0].attempts) > max)
    throw new AppError(429, "محاولات كثيرة. يرجى المحاولة لاحقاً.");
}
export async function audit(
  actor: string | null,
  action: string,
  targetType: string,
  targetId?: string | null,
) {
  await query(
    "INSERT INTO activity_logs (id,actor_id,action,target_type,target_id) VALUES ($1,$2,$3,$4,$5)",
    [randomUUID(), actor, action, targetType, targetId || null],
  );
}
export async function login(
  email: string,
  password: string,
  request: NextRequest,
) {
  await rateLimit(`login-ip:${requestIp(request)}`, 15, 15);
  await rateLimit(`login-account:${email.toLowerCase()}`, 8, 15);
  const result = await query<User & { password_hash: string; active: boolean }>(
    "SELECT id,name,email,role,password_hash,active FROM users WHERE email=$1",
    [email.trim().toLowerCase()],
  );
  const user = result.rows[0];
  // A valid fixed-format hash keeps unknown accounts on the same expensive password path.
  const dummy = "scrypt$00000000000000000000000000000000$" + "00".repeat(64);
  const valid = await verifyPassword(password, user?.password_hash || dummy);
  if (!user || !user.active || !valid)
    throw new AppError(401, "البريد الإلكتروني أو كلمة المرور غير صحيحة.");
  const token = randomBytes(32).toString("hex");
  await query("DELETE FROM sessions WHERE expires_at<NOW()");
  await query(
    "INSERT INTO sessions (token_hash,user_id,expires_at) VALUES ($1,$2,NOW()+INTERVAL '8 hours')",
    [hash(token), user.id],
  );
  await audit(user.id, "login", "session");
  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}
export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 8 * 60 * 60,
  });
}
export async function logout(response: NextResponse) {
  const token = (await cookies()).get(COOKIE)?.value;
  if (token)
    await query("DELETE FROM sessions WHERE token_hash=$1", [hash(token)]);
  response.cookies.set(COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}
export function apiError(error: unknown) {
  if (error instanceof AppError)
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  if (error && typeof error === "object" && "issues" in error)
    return NextResponse.json(
      { error: "تحقق من البيانات المدخلة وحاول مرة أخرى." },
      { status: 400 },
    );
  const code = (error as { code?: string })?.code;
  if (code === "23505")
    return NextResponse.json(
      { error: "هذا السجل موجود بالفعل أو أن الموعد محجوز لهذا الموظف." },
      { status: 409 },
    );
  if (
    code === "23503" ||
    code === "23514" ||
    code === "22007" ||
    code === "22008"
  )
    return NextResponse.json(
      { error: "البيانات أو المراجع المختارة غير صالحة." },
      { status: 400 },
    );
  console.error("API error:", error);
  return NextResponse.json(
    { error: "حدث خطأ غير متوقع. يرجى المحاولة لاحقاً." },
    { status: 500 },
  );
}

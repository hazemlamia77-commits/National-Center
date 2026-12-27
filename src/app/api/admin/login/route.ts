import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  readJson,
  apiError,
  assertJson,
  assertSameOrigin,
  login,
  setSessionCookie,
} from "@/lib/security";
const schema = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(1).max(200),
});
export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    assertJson(request);
    const data = schema.parse(await readJson(request));
    const session = await login(data.email, data.password, request);
    const response = NextResponse.json({ user: session.user });
    setSessionCookie(response, session.token);
    return response;
  } catch (error) {
    return apiError(error);
  }
}

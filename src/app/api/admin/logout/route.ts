import { NextRequest, NextResponse } from "next/server";
import { apiError, assertSameOrigin, logout } from "@/lib/security";
export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const response = NextResponse.json({ ok: true });
    await logout(response);
    return response;
  } catch (error) {
    return apiError(error);
  }
}

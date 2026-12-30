import { NextResponse } from "next/server";
import { backendPath } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/auth/session";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));

  let response: Response;
  try {
    response = await fetch(backendPath("/api/auth/demo-login"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      {
        statusCode: 502,
        code: "BACKEND_UNAVAILABLE",
        message: "Server tidak dapat dihubungi. Coba lagi.",
      },
      { status: 502 },
    );
  }

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    return NextResponse.json(payload, { status: response.status });
  }

  const result = NextResponse.json({ user: payload.user }, { status: 200 });
  result.cookies.set(SESSION_COOKIE, payload.accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: payload.expiresIn ?? 8 * 60 * 60,
  });
  return result;
}

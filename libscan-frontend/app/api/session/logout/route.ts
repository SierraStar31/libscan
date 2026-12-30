import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/session";

export async function POST() {
  const result = NextResponse.json({ status: "ok" }, { status: 200 });
  result.cookies.delete(SESSION_COOKIE);
  return result;
}

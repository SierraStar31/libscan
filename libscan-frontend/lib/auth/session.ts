import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "libscan_session";

function secretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET belum diatur di .env");
  }
  return new TextEncoder().encode(secret);
}

function sessionHours() {
  const value = Number(process.env.JWT_EXPIRES_IN_HOURS ?? 8);
  return Number.isFinite(value) && value > 0 ? value : 8;
}

export async function signSession(userId: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${sessionHours()}h`)
    .sign(secretKey());
}

export type SessionToken = {
  sub: string;
  iat: number;
};

export async function readSession(token: string): Promise<SessionToken | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ["HS256"],
    });
    if (typeof payload.sub !== "string") return null;
    const iat = typeof payload.iat === "number" ? payload.iat : null;
    if (iat === null) return null;
    return { sub: payload.sub, iat };
  } catch {
    return null;
  }
}

export async function readSessionUserId(token: string) {
  const session = await readSession(token);
  return session?.sub ?? null;
}

/** BR-6 PRD-002 / BR-18: token yang terbit sebelum passwordChangedAt tidak berlaku. */
export function isSessionStale(
  tokenIat: number,
  passwordChangedAt: Date | null,
): boolean {
  if (!passwordChangedAt) return false;
  return tokenIat * 1000 < passwordChangedAt.getTime();
}

export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionHours() * 60 * 60,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSessionCookie() {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

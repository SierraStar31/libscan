export const SESSION_COOKIE = "libscan_session";

function secretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET belum diatur di .env");
  }
  return new TextEncoder().encode(secret);
}

export async function readSession(token: string) {
  const { jwtVerify } = await import("jose");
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

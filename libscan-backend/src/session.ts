export const SESSION_COOKIE = "libscan_session";

function secretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET belum diatur di .env");
  }
  return new TextEncoder().encode(secret);
}

export async function readSessionUserId(token: string) {
  const { jwtVerify } = await import("jose");
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ["HS256"],
    });
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

import { redirect } from "next/navigation";
import { backendFetch } from "@/lib/api";
import { getSessionCookie } from "./session";
import { homeForRole, type SessionRole } from "./roles";

export { homeForRole };
export type { SessionRole };

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: SessionRole;
};

/**
 * Baca user sesi dari backend (`GET /api/auth/me`). Backend yang memeriksa
 * token, status ACTIVE, dan `passwordChangedAt` — frontend tidak lagi
 * menyentuh database.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = await getSessionCookie();
  if (!token) return null;

  try {
    const response = await backendFetch("/api/auth/me", { token });
    if (!response.ok) return null;
    const user = (await response.json()) as SessionUser;
    return user;
  } catch {
    return null;
  }
}

export async function requireUser(nextPath?: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login");
  }
  return user;
}

export async function requireRole(
  roles: SessionRole[],
  nextPath?: string,
): Promise<SessionUser> {
  const user = await requireUser(nextPath);
  if (!roles.includes(user.role)) {
    redirect("/akses-ditolak");
  }
  return user;
}

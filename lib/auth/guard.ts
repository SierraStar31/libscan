import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionCookie, readSessionUserId } from "./session";

export type SessionRole = "MEMBER" | "STAFF" | "ADMIN";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: SessionRole;
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = await getSessionCookie();
  if (!token) return null;

  const userId = await readSessionUserId(token);
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, status: true },
  });

  if (!user || user.status !== "ACTIVE") return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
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

export function homeForRole(role: SessionRole) {
  return role === "MEMBER" ? "/books" : "/admin/dashboard";
}

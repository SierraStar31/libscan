import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { Request } from "express";
import { SESSION_COOKIE, isSessionStale, readSession } from "../session";
import { PrismaService } from "../prisma/prisma.service";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "MEMBER" | "STAFF" | "ADMIN";
};

export async function getSessionUser(
  request: Request,
  prisma: PrismaService,
): Promise<SessionUser | null> {
  const token = request.cookies?.[SESSION_COOKIE];
  if (!token) return null;

  const session = await readSession(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      passwordChangedAt: true,
    },
  });

  if (!user || user.status !== "ACTIVE") return null;
  if (isSessionStale(session.iat, user.passwordChangedAt)) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<Request>();
    return request["sessionUser"] as SessionUser | null;
  },
);

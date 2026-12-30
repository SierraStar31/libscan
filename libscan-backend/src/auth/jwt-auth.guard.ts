import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import { PrismaService } from "../prisma/prisma.service";
import { fail } from "../common/errors";
import { isSessionStale, readSession } from "./jwt";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "MEMBER" | "STAFF" | "ADMIN";
};

export function bearerToken(request: Request): string | null {
  const header = request.headers.authorization;
  if (!header) return null;
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;
  return token;
}

/**
 * Muat user dari database untuk token Bearer. Dipakai JwtAuthGuard dan
 * OptionalJwtGuard supaya aturan sesi (status, passwordChangedAt) hanya ada
 * di satu tempat.
 */
export async function resolveSessionUser(
  prisma: PrismaService,
  token: string,
): Promise<{
  user: SessionUser | null;
  status: "PENDING" | "ACTIVE" | "INACTIVE" | null;
  reason: "INVALID" | "STALE" | null;
}> {
  const session = await readSession(token);
  if (!session) return { user: null, status: null, reason: "INVALID" };

  const row = await prisma.user.findUnique({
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
  if (!row) return { user: null, status: null, reason: "INVALID" };

  if (isSessionStale(session.iat, row.passwordChangedAt)) {
    return { user: null, status: row.status, reason: "STALE" };
  }

  return {
    user: { id: row.id, name: row.name, email: row.email, role: row.role },
    status: row.status,
    reason: null,
  };
}

/**
 * Baca token Bearer, muat user dari database tiap request, dan pastikan
 * akun ACTIVE (PRD-002: "status selalu dibaca dari database").
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = bearerToken(request);
    if (!token) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: "UNAUTHORIZED",
        message: "Belum masuk",
      });
    }

    const { user, status, reason } = await resolveSessionUser(
      this.prisma,
      token,
    );
    if (!user) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: "UNAUTHORIZED",
        message:
          reason === "STALE"
            ? "Sesi sudah tidak berlaku. Masuk lagi."
            : "Sesi tidak valid",
      });
    }

    if (status === "PENDING") {
      fail("ACCOUNT_NOT_VERIFIED", "Akun belum terverifikasi");
    }
    if (status !== "ACTIVE") {
      fail("ACCOUNT_NOT_ACTIVE", "Akun tidak aktif");
    }

    request["sessionUser"] = user;
    return true;
  }
}

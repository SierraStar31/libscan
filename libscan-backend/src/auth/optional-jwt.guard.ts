import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import type { Request } from "express";
import { PrismaService } from "../prisma/prisma.service";
import { bearerToken, resolveSessionUser } from "./jwt-auth.guard";

/**
 * Isi `request.sessionUser` bila Bearer valid, tapi jangan menolak permintaan
 * tanpa token. Dipakai endpoint publik yang menampilkan info berbeda saat login.
 */
@Injectable()
export class OptionalJwtGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = bearerToken(request);
    if (!token) return true;

    const { user, status } = await resolveSessionUser(this.prisma, token);
    if (!user || status !== "ACTIVE") return true;

    request["sessionUser"] = user;
    return true;
  }
}

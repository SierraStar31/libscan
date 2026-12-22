import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import { PrismaService } from "../prisma/prisma.service";
import { getSessionUser } from "./session-user";

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const user = await getSessionUser(request, this.prisma);
    if (!user) {
      throw new UnauthorizedException({ message: "Belum masuk" });
    }
    request["sessionUser"] = user;
    return true;
  }
}

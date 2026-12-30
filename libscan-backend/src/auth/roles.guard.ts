import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { fail } from "../common/errors";
import { ROLES_KEY, type Role } from "./roles.decorator";
import type { SessionUser } from "./jwt-auth.guard";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles || roles.length === 0) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const user = request["sessionUser"] as SessionUser | undefined;

    if (!user) {
      fail("FORBIDDEN", "Akses ditolak");
    }
    if (!roles.includes(user.role)) {
      fail("FORBIDDEN", "Kamu tidak punya akses ke fitur ini");
    }
    return true;
  }
}

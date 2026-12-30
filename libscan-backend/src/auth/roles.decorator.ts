import { SetMetadata } from "@nestjs/common";

export type Role = "MEMBER" | "STAFF" | "ADMIN";

export const ROLES_KEY = "roles";

export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

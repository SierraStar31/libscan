import { createHash, randomBytes } from "node:crypto";
import {
  RESET_TOKEN_TTL_MINUTES,
  VERIFICATION_TOKEN_TTL_HOURS,
} from "../config/constants";

export function hashToken(raw: string) {
  return createHash("sha256").update(raw).digest("hex");
}

export function generateToken() {
  return randomBytes(32).toString("hex");
}

export { VERIFICATION_TOKEN_TTL_HOURS, RESET_TOKEN_TTL_MINUTES };
export const RESEND_COOLDOWN_SECONDS = 60;
export const RESEND_LIMIT_PER_HOUR = 3;

export function expiresInMinutes(minutes: number) {
  return new Date(Date.now() + minutes * 60 * 1000);
}

export function expiresInHours(hours: number) {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

function numberFromEnv(name: string, fallback: number) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export const LOAN_DAYS = numberFromEnv("LOAN_DAYS", 7);
export const MAX_ACTIVE_LOANS = numberFromEnv("MAX_ACTIVE_LOANS", 3);
export const MAX_RENEWALS = numberFromEnv("MAX_RENEWALS", 1);
export const RENEW_DAYS = numberFromEnv("RENEW_DAYS", 7);
export const FINE_PER_DAY = numberFromEnv("FINE_PER_DAY", 1000);
export const RESERVATION_HOLD_DAYS = numberFromEnv("RESERVATION_HOLD_DAYS", 2);
export const MAX_ACTIVE_RESERVATIONS = numberFromEnv(
  "MAX_ACTIVE_RESERVATIONS",
  2,
);

export const VERIFICATION_TOKEN_TTL_HOURS = numberFromEnv(
  "VERIFICATION_TOKEN_TTL_HOURS",
  24,
);
export const RESET_TOKEN_TTL_MINUTES = numberFromEnv(
  "RESET_TOKEN_TTL_MINUTES",
  60,
);

export const APP_TIMEZONE = process.env.APP_TIMEZONE ?? "Asia/Makassar";
export const ALLOWED_EMAIL_DOMAIN =
  process.env.ALLOWED_EMAIL_DOMAIN ?? "students.universitasmulia.ac.id";
export const DEMO_MODE = process.env.DEMO_MODE === "true";

export const PAGE_SIZE = 12;

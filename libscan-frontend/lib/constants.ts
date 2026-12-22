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

export const PAGE_SIZE = 12;

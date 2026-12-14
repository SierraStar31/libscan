// Aman dipakai di server maupun klien. Di klien, variabel non-publik menjadi
// undefined saat build, jadi NEXT_PUBLIC_APP_TIMEZONE didahulukan.
export const TIMEZONE =
  process.env.NEXT_PUBLIC_APP_TIMEZONE ??
  process.env.APP_TIMEZONE ??
  "Asia/Makassar";

export function formatRupiah(value: number) {
  return `Rp${value.toLocaleString("id-ID")}`;
}

export function formatDate(value: Date | string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: TIMEZONE,
  }).format(new Date(value));
}

export function formatLongDate(value: Date | string) {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TIMEZONE,
  }).format(new Date(value));
}

export function formatDayAndDate(value: Date | string) {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: TIMEZONE,
  }).format(new Date(value));
}

export function formatClock(value: Date | string) {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIMEZONE,
  }).format(new Date(value));
}

function dayKey(value: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: TIMEZONE,
  }).format(value);
}

export function calendarDayDiff(target: Date, from: Date = new Date()) {
  const a = Date.parse(`${dayKey(target)}T00:00:00Z`);
  const b = Date.parse(`${dayKey(from)}T00:00:00Z`);
  return Math.round((a - b) / 86_400_000);
}

// Aman dipakai di server maupun klien. Di klien, variabel non-publik menjadi
// undefined saat build, jadi NEXT_PUBLIC_APP_TIMEZONE didahulukan.
export const TIMEZONE =
  process.env.NEXT_PUBLIC_APP_TIMEZONE ??
  process.env.APP_TIMEZONE ??
  "Asia/Makassar";

export function formatLongDate(value: Date | string) {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TIMEZONE,
  }).format(new Date(value));
}

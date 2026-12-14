const TIMEZONE = process.env.APP_TIMEZONE ?? "Asia/Makassar";

function zonedParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);

  const map: Record<string, string> = {};
  for (const part of parts) map[part.type] = part.value;

  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour) % 24,
    minute: Number(map.minute),
    second: Number(map.second),
  };
}

function offsetMinutes(date: Date) {
  const parts = zonedParts(date);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return (asUtc - date.getTime()) / 60_000;
}

export function endOfDayInZone(date: Date, addDays = 0) {
  const parts = zonedParts(date);
  const guess = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day + addDays, 23, 59, 59),
  );
  const offset = offsetMinutes(guess);
  return new Date(guess.getTime() - offset * 60_000);
}

export function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * 86_400_000);
}

export function isPast(date: Date) {
  return date.getTime() < Date.now();
}

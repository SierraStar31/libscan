import { formatLongDate, TIMEZONE } from "@/lib/format";

function dateKey(value: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: TIMEZONE,
  }).format(value);
}

function nextDateKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

export function googleCalendarUrl({
  title,
  code,
  dueDate,
}: {
  title: string;
  code: string;
  dueDate: string;
}) {
  const due = new Date(dueDate);
  const start = dateKey(due).replaceAll("-", "");
  const end = nextDateKey(dateKey(due)).replaceAll("-", "");

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Kembalikan buku: ${title}`,
    dates: `${start}/${end}`,
    details: `Kode eksemplar ${code}. Jatuh tempo ${formatLongDate(
      dueDate,
    )}. Denda berlaku bila terlambat. Kembalikan ke petugas perpustakaan.`,
    ctz: TIMEZONE,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

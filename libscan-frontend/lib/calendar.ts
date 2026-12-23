import { formatLongDate, TIMEZONE } from "@/lib/format";

function dateKey(value: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: TIMEZONE,
  }).format(value);
}

/** Tanggal jatuh tempo dalam format `YYYYMMDD` menurut zona waktu kampus. */
function compactDay(dueDate: string) {
  return dateKey(new Date(dueDate)).replaceAll("-", "");
}

/**
 * Google Calendar (Android dan aplikasi Google Kalender di iPhone). Membuka
 * aplikasi langsung dengan acara terisi; tidak mengunduh berkas.
 * FR-3 & FR-11 PRD-009: 09.00-10.00 waktu lokal pada tanggal jatuh tempo.
 */
export function googleCalendarUrl({
  title,
  code,
  dueDate,
}: {
  title: string;
  code: string;
  dueDate: string;
}) {
  const day = compactDay(dueDate);
  const start = `${day}T090000`;
  const end = `${day}T100000`;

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

/** Isi VEVENT RFC 5545 untuk dipakai di dalam data URL (Apple Calendar). */
function icsData({
  title,
  code,
  dueDate,
}: {
  title: string;
  code: string;
  dueDate: string;
}) {
  const day = compactDay(dueDate);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LibScan//Perpustakaan Universitas Mulia//ID",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:loan-${code}-${day}@perpustakaan-qr`,
    `DTSTAMP:${day}T000000Z`,
    `DTSTART:${day}T090000`,
    `DTEND:${day}T100000`,
    `SUMMARY:${`Kembalikan buku: ${title}`}`,
    `DESCRIPTION:Kode eksemplar ${code}. Jatuh tempo ${formatLongDate(
      dueDate,
    )}. Denda berlaku bila terlambat. Kembalikan ke petugas perpustakaan.`,
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    "DESCRIPTION:Besok jatuh tempo pengembalian buku",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n");
}

/**
 * Apple Calendar (iPhone/iPad). `data:text/calendar` dibuka langsung oleh iOS
 * sebagai "Tambah ke Kalender" alih-alih mengunduh berkas `.ics`.
 */
export function appleCalendarUrl({
  title,
  code,
  dueDate,
}: {
  title: string;
  code: string;
  dueDate: string;
}) {
  const data = icsData({ title, code, dueDate });
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(data)}`;
}

/**
 * Pilih tautan kalender sesuai perangkat: Apple Calendar di iOS/iPadOS,
 * Google Calendar (aplikasi kalender bawaan Android) di perangkat lain.
 */
export function deviceCalendarUrl(input: {
  title: string;
  code: string;
  dueDate: string;
  userAgent?: string;
}) {
  const ua = input.userAgent ?? "";
  const isApple =
    /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && /Safari/i.test(ua));

  return isApple ? appleCalendarUrl(input) : googleCalendarUrl(input);
}

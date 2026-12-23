import "./test-env";
import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarDayDiff } from "@/lib/format";
import { endOfDayInZone, addDays } from "@/lib/time";
import {
  appleCalendarUrl,
  deviceCalendarUrl,
  googleCalendarUrl,
} from "@/lib/calendar";

// TC-15 PRD-005: kembali 00.10 hari berikutnya zona kampus (UTC masih hari sama) = 1 hari terlambat.
test("calendarDayDiff menghitung hari sesuai zona kampus", () => {
  // 2026-01-02 00:10 WITA = 2026-01-01 16:10 UTC
  const due = new Date("2026-01-01T23:59:59+08:00"); // 15:59:59Z
  const returned = new Date("2026-01-02T00:10:00+08:00"); // 16:10Z hari sebelumnya
  assert.equal(calendarDayDiff(returned, due), 1);
});

test("calendarDayDiff nol saat kembali di hari yang sama", () => {
  const due = new Date("2026-01-01T23:59:59+08:00");
  const returned = new Date("2026-01-01T23:30:00+08:00");
  assert.equal(calendarDayDiff(returned, due), 0);
});

// BR-01: jatuh tempo pukul 23.59.59 zona kampus pada hari ke-LOAN_DAYS.
test("endOfDayInZone menaruh jatuh tempo di 23:59 zona kampus", () => {
  const now = new Date("2026-01-01T10:00:00+08:00");
  const due = endOfDayInZone(now, 7);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(due);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  assert.equal(map.year, "2026");
  assert.equal(map.month, "01");
  assert.equal(map.day, "08");
  assert.equal(map.hour, "23");
  assert.equal(map.minute, "59");
});

test("addDays menambah hari dengan benar", () => {
  const base = new Date("2026-01-01T00:00:00Z");
  assert.equal(addDays(base, 7).toISOString(), "2026-01-08T00:00:00.000Z");
});

// FR-3 & FR-11 PRD-009: acara 09.00-10.00 waktu lokal pada tanggal jatuh tempo.
test("googleCalendarUrl memakai 09:00-10:00 waktu lokal", () => {
  const url = googleCalendarUrl({
    title: "Buku A",
    code: "BK-000123",
    dueDate: "2026-01-08T23:59:59+08:00",
  });
  const params = new URL(url).searchParams;
  assert.equal(params.get("dates"), "20260108T090000/20260108T100000");
  assert.equal(params.get("ctz"), "Asia/Makassar");
  assert.match(params.get("text") ?? "", /^Kembalikan buku: /);
  assert.match(params.get("details") ?? "", /BK-000123/);
});

// PRD-009: iPhone membuka Apple Calendar lewat data URL (tanpa unduhan .ics).
test("appleCalendarUrl mengembalikan data:text/calendar dengan acara 09:00-10:00", () => {
  const url = appleCalendarUrl({
    title: "Buku A",
    code: "BK-000123",
    dueDate: "2026-01-08T23:59:59+08:00",
  });
  assert.match(url, /^data:text\/calendar;charset=utf-8,/);
  const body = decodeURIComponent(url.slice(url.indexOf(",") + 1));
  assert.match(body, /BEGIN:VCALENDAR/);
  assert.match(body, /DTSTART:20260108T090000/);
  assert.match(body, /DTEND:20260108T100000/);
  assert.match(body, /BEGIN:VALARM/);
  assert.doesNotMatch(body, /DTSTART;VALUE=DATE/);
});

test("deviceCalendarUrl memilih Apple Calendar untuk iPhone", () => {
  const url = deviceCalendarUrl({
    title: "Buku A",
    code: "BK-000123",
    dueDate: "2026-01-08T23:59:59+08:00",
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit",
  });
  assert.match(url, /^data:text\/calendar/);
});

test("deviceCalendarUrl memilih Google Calendar untuk Android", () => {
  const url = deviceCalendarUrl({
    title: "Buku A",
    code: "BK-000123",
    dueDate: "2026-01-08T23:59:59+08:00",
    userAgent: "Mozilla/5.0 (Linux; Android 14) AppleWebKit",
  });
  assert.match(url, /^https:\/\/calendar\.google\.com\/calendar\/render/);
});

import { getSessionUser } from "@/lib/auth/guard";
import { prisma } from "@/lib/db";
import { formatLongDate } from "@/lib/format";

const TIMEZONE = process.env.APP_TIMEZONE ?? "Asia/Makassar";

function escapeIcs(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function ymd(value: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(value)
    .replaceAll("-", "");
}

function stamp(value: Date) {
  return `${value.toISOString().replace(/[-:]/g, "").split(".")[0]}Z`;
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/loans/[id]/calendar">,
) {
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ message: "Belum masuk" }, { status: 401 });
  }

  const { id } = await params;
  const loan = await prisma.loan.findFirst({
    where: { id, userId: user.id },
    select: {
      id: true,
      dueDate: true,
      renewCount: true,
      status: true,
      copy: {
        select: {
          code: true,
          book: { select: { title: true } },
        },
      },
    },
  });

  if (!loan) {
    return Response.json({ message: "Pinjaman tidak ditemukan" }, { status: 404 });
  }
  if (loan.status !== "ACTIVE") {
    return Response.json({ message: "Pinjaman sudah tidak aktif" }, { status: 409 });
  }

  const title = loan.copy.book.title.slice(0, 120);
  const nextDay = new Date(loan.dueDate.getTime() + 86_400_000);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LibScan//Perpustakaan Universitas Mulia//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:loan-${loan.id}@libscan.local`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART;VALUE=DATE:${ymd(loan.dueDate)}`,
    `DTEND;VALUE=DATE:${ymd(nextDay)}`,
    `SEQUENCE:${loan.renewCount}`,
    `SUMMARY:${escapeIcs(`Kembalikan buku: ${title}`)}`,
    `DESCRIPTION:${escapeIcs(
      `Kode eksemplar ${loan.copy.code}. Jatuh tempo ${formatLongDate(
        loan.dueDate,
      )}. Denda berlaku bila terlambat. Kembalikan ke petugas perpustakaan.`,
    )}`,
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    "DESCRIPTION:Besok jatuh tempo pengembalian buku",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return new Response(`${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="jatuh-tempo-${loan.copy.code}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}

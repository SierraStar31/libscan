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

function foldLine(line: string) {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;

  const parts: string[] = [];
  let current = "";
  let bytes = 0;

  for (const char of line) {
    const charBytes = encoder.encode(char).length;
    if (bytes + charBytes > 75) {
      parts.push(current);
      current = ` ${char}`;
      bytes = 1 + charBytes;
    } else {
      current += char;
      bytes += charBytes;
    }
  }
  if (current) parts.push(current);

  return parts.join("\r\n");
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
  { params }: RouteContext<"/api/loans/[id]/calendar.ics">,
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

  const body = `${lines.map(foldLine).join("\r\n")}\r\n`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="jatuh-tempo-${loan.copy.code}.ics"`,
      "Content-Length": String(new TextEncoder().encode(body).length),
      "Cache-Control": "private, no-cache",
    },
  });
}

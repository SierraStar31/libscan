import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { TIMEZONE, formatLongDate } from "../format";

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

export type CalendarResult =
  | { status: "ok"; body: string; code: string }
  | { status: "not_found" }
  | { status: "inactive" };

@Injectable()
export class LoansService {
  constructor(private readonly prisma: PrismaService) {}

  async loanIcs(userId: string, id: string): Promise<CalendarResult> {
    const loan = await this.prisma.loan.findFirst({
      where: { id, userId },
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

    if (!loan) return { status: "not_found" };
    if (loan.status !== "ACTIVE") return { status: "inactive" };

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
    return { status: "ok", body, code: loan.copy.code };
  }
}

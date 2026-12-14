"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { renewLoanAction, type RenewState } from "@/lib/actions/loans";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icons";
import { formatDate, formatRupiah } from "@/lib/format";

export type LoanCardData = {
  id: string;
  code: string;
  bookId: string;
  title: string;
  author: string;
  borrowedAt: string;
  dueDate: string;
  daysLeft: number;
  overdue: boolean;
  estimatedFine: number;
  canRenew: boolean;
  blockedReasonText: string | null;
};

function DueBadge({ daysLeft, overdue }: { daysLeft: number; overdue: boolean }) {
  if (overdue) {
    return <Badge tone="danger">Terlambat {Math.abs(daysLeft)} hari</Badge>;
  }
  if (daysLeft === 0) return <Badge tone="warning">Jatuh tempo hari ini</Badge>;
  if (daysLeft <= 2) return <Badge tone="warning">Sisa {daysLeft} hari</Badge>;
  return <Badge tone="success">Sisa {daysLeft} hari</Badge>;
}

function CalendarButton({ loan }: { loan: LoanCardData }) {
  return (
    <a
      href={`/api/loans/${loan.id}/calendar`}
      className={buttonStyles("secondary", "sm")}
    >
      <Icon name="calendar" className="size-4" />
      Tambahkan pengingat ke kalender
    </a>
  );
}

function RenewDialog({ loan }: { loan: LoanCardData }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<RenewState, FormData>(
    renewLoanAction,
    {},
  );

  const newDueDate = state.dueDate
    ? formatDate(state.dueDate)
    : null;

  return (
    <>
      <Button
        variant="primary"
        size="sm"
        disabled={!loan.canRenew}
        onClick={() => setOpen(true)}
      >
        Perpanjang
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Perpanjang pinjaman"
        description={`Perpanjang ${loan.title}? Jatuh tempo berubah dari ${formatDate(
          loan.dueDate,
        )} menjadi ${newDueDate ?? "7 hari setelah jatuh tempo lama"}.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <form action={formAction}>
              <input type="hidden" name="loanId" value={loan.id} />
              <Button type="submit" disabled={pending || Boolean(state.dueDate)}>
                {pending ? "Memproses..." : "Perpanjang"}
              </Button>
            </form>
          </>
        }
      >
        {state.error ? (
          <p role="alert" className="text-sm font-medium text-danger">
            {state.error}
          </p>
        ) : null}
        {state.dueDate ? (
          <p className="text-sm text-success">
            Perpanjangan berhasil. Jatuh tempo baru {newDueDate}.{" "}
            <Link href="/my-loans" className="font-medium underline">
              Perbarui pengingat kalender
            </Link>
          </p>
        ) : (
          <p className="text-sm text-muted">
            Perpanjangan hanya bisa dilakukan sekali, sebelum jatuh tempo, dan
            bila tidak ada anggota lain yang mengantre.
          </p>
        )}
      </Dialog>
    </>
  );
}

export function LoanCard({ loan }: { loan: LoanCardData }) {
  return (
    <article className="rounded-card border border-line bg-paper p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-semibold leading-snug text-ink">
            {loan.title}
          </h3>
          <p className="text-sm text-ink-soft">{loan.author}</p>
          <p className="mt-0.5 font-mono text-xs text-muted">{loan.code}</p>
        </div>
        <DueBadge daysLeft={loan.daysLeft} overdue={loan.overdue} />
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div>
          <dt className="text-xs text-muted">Tanggal pinjam</dt>
          <dd className="text-ink">{formatDate(loan.borrowedAt)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Jatuh tempo</dt>
          <dd className="font-medium text-ink">{formatDate(loan.dueDate)}</dd>
        </div>
      </dl>

      {loan.overdue ? (
        <p className="mt-3 rounded-field bg-danger-soft px-3 py-2 text-xs text-danger">
          Estimasi denda saat ini: {formatRupiah(loan.estimatedFine)} (belum
          dicatat, final saat dikembalikan)
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <RenewDialog loan={loan} />
        <CalendarButton loan={loan} />
        <Link
          href={`/books/${loan.bookId}`}
          className={buttonStyles("ghost", "sm")}
        >
          Detail buku
        </Link>
      </div>

      {!loan.canRenew && loan.blockedReasonText ? (
        <p className="mt-2 text-xs text-muted">{loan.blockedReasonText}</p>
      ) : null}
    </article>
  );
}

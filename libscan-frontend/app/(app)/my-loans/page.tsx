import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { DismissibleBanner } from "@/components/domain/dismissible-banner";
import { LoanCard } from "@/components/domain/loan-card";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Stat } from "@/components/ui/stat";
import { Pagination } from "@/components/ui/pagination";
import { TabLinks } from "@/components/ui/tabs";
import { requireUser } from "@/lib/auth/guard";
import { formatDate, formatRupiah } from "@/lib/format";
import {
  getMyFines,
  getMyLoanHistory,
  getMyLoanSummary,
  getMyLoans,
  renewBlockMessage,
} from "@/lib/queries/loans";
import { getReadyReservationBanner } from "@/lib/queries/reservations";
import { cn } from "@/lib/cn";

export const instant = false;

export const metadata: Metadata = {
  title: "Pinjaman Saya",
};

type Tab = "active" | "history" | "fines";

export default async function MyLoansPage({ searchParams }: PageProps<"/my-loans">) {
  const user = await requireUser();
  await connection();
  const params = await searchParams;
  const tab: Tab =
    params.tab === "history" || params.tab === "fines" ? params.tab : "active";
  const historyPage = Math.max(1, Number(params.hpage) || 1);
  const finesPage = Math.max(1, Number(params.fpage) || 1);

  const [loans, summary, history, fines, readyBanner] = await Promise.all([
    getMyLoans(),
    getMyLoanSummary(),
    getMyLoanHistory(),
    getMyFines(),
    getReadyReservationBanner(),
  ]);

  const dueSoon = loans.filter((loan) => !loan.overdue && loan.daysLeft <= 2);

  const PAGE = 10;
  const historyTotalPages = Math.max(1, Math.ceil(history.length / PAGE));
  const finesTotalPages = Math.max(1, Math.ceil(fines.length / PAGE));
  const pagedHistory = history.slice((historyPage - 1) * PAGE, historyPage * PAGE);
  const pagedFines = fines.slice((finesPage - 1) * PAGE, finesPage * PAGE);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
      {dueSoon.length > 0 ? (
        <div className="-mx-4 mb-5 sm:-mx-6">
          <DismissibleBanner
            id="due-soon"
            message={`${dueSoon.length} buku jatuh tempo dalam 2 hari.`}
            href="/my-loans"
            linkLabel="Lihat pinjaman"
          />
        </div>
      ) : null}

      {readyBanner ? (
        <div className="-mx-4 mb-5 sm:-mx-6">
          <DismissibleBanner
            id={`ready-${readyBanner.id}`}
            tone="info"
            message={`Buku ${readyBanner.book.title} siap diambil${
              readyBanner.expiresAt
                ? ` sampai ${formatDate(readyBanner.expiresAt)}`
                : ""
            }.`}
            href="/my-reservations"
            linkLabel="Buka reservasi"
          />
        </div>
      ) : null}

      <h1 className="font-serif text-3xl tracking-tight text-ink">Pinjaman Saya</h1>
      <p className="mt-1.5 text-sm text-muted">
        Pantau jatuh tempo, perpanjang sekali, dan lihat denda.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Stat
          label="Pinjaman aktif"
          value={`${summary.activeCount} dari ${summary.maxActive}`}
        />
        <Stat
          label="Terlambat"
          value={summary.overdueCount}
          tone={summary.overdueCount > 0 ? "danger" : "default"}
        />
        <Stat
          label="Denda belum lunas"
          value={formatRupiah(summary.unpaidFineTotal)}
          tone={summary.unpaidFineTotal > 0 ? "warning" : "default"}
        />
      </div>

      {summary.blockedFromBorrowing ? (
        <div className="mt-4 rounded-field border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger">
          Kamu belum bisa meminjam. Kembalikan buku yang terlambat dan lunasi denda
          ke petugas.
        </div>
      ) : null}

      <TabLinks
        label="Bagian pinjaman"
        current={`/my-loans?tab=${tab}`}
        items={[
          { href: "/my-loans?tab=active", label: "Aktif", count: loans.length },
          { href: "/my-loans?tab=history", label: "Riwayat" },
          { href: "/my-loans?tab=fines", label: "Denda" },
        ]}
        className="mt-6"
      />

      <div className="mt-5">
        {tab === "active" ? (
          loans.length === 0 ? (
            <EmptyState
              title="Kamu belum meminjam buku"
              description="Cari judul di katalog, lalu pindai QR di buku untuk meminjam."
              action={
                <Link href="/books" className={buttonStyles("primary", "md")}>
                  Cari buku
                </Link>
              }
            />
          ) : (
            <div className="grid gap-3">
              {loans.map((loan) => (
                <LoanCard
                  key={loan.id}
                  loan={{
                    id: loan.id,
                    code: loan.code,
                    bookId: loan.bookId,
                    title: loan.title,
                    author: loan.author,
                    borrowedAt: loan.borrowedAt,
                    dueDate: loan.dueDate,
                    daysLeft: loan.daysLeft,
                    overdue: loan.overdue,
                    estimatedFine: loan.estimatedFine,
                    canRenew: loan.canRenew,
                    blockedReasonText: loan.blockedReason
                      ? renewBlockMessage[loan.blockedReason]
                      : null,
                  }}
                />
              ))}
            </div>
          )
        ) : null}

        {tab === "history" ? (
          history.length === 0 ? (
            <EmptyState
              title="Belum ada riwayat pinjaman"
              description="Pinjaman yang sudah dikembalikan atau ditandai hilang akan tercatat di sini."
              action={
                <Link href="/books" className={buttonStyles("primary", "md")}>
                  Cari buku
                </Link>
              }
            />
          ) : (
            <Card>
              <CardHeader title="Riwayat pinjaman" />
              <CardBody className="p-0">
                <ul className="divide-y divide-line">
                  {pagedHistory.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-start justify-between gap-2 px-5 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink">
                          {item.copy.book.title}
                        </p>
                        <p className="text-xs text-muted">
                          <span className="font-mono">{item.copy.code}</span> ·{" "}
                          {formatDate(item.borrowedAt)}
                        </p>
                      </div>
                      <div className="text-right text-xs">
                        <Badge tone={item.status === "LOST" ? "danger" : "neutral"}>
                          {item.status === "LOST" ? "Hilang" : "Dikembalikan"}
                        </Badge>
                        <p className="mt-1 text-muted">
                          {item.status === "LOST"
                            ? item.lostAt
                              ? `Hilang ${formatDate(item.lostAt)}`
                              : "Hilang"
                            : item.returnedAt
                              ? `Kembali ${formatDate(item.returnedAt)}`
                              : "-"}
                        </p>
                        {item.fine ? (
                          <p
                            className={cn(
                              "mt-0.5",
                              item.fine.paid ? "text-muted" : "font-medium text-danger",
                            )}
                          >
                            Denda {formatRupiah(item.fine.amount)}
                            {item.fine.paid ? " (lunas)" : " (belum lunas)"}
                          </p>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
                <Pagination
                  page={historyPage}
                  totalPages={historyTotalPages}
                  makeHref={(next) =>
                    `/my-loans?tab=history${next > 1 ? `&hpage=${next}` : ""}`
                  }
                  className="px-5 pb-4"
                />
              </CardBody>
            </Card>
          )
        ) : null}

        {tab === "fines" ? (
          fines.length === 0 ? (
            <EmptyState
              title="Tidak ada denda"
              description="Denda muncul bila buku dikembalikan terlambat atau ditandai hilang."
            />
          ) : (
            <Card>
              <CardHeader
                title="Denda"
                description="Pembayaran dilakukan tunai ke petugas perpustakaan"
              />
              <CardBody className="p-0">
                <ul className="divide-y divide-line">
                  {pagedFines.map((fine) => (
                    <li
                      key={fine.id}
                      className="flex flex-wrap items-start justify-between gap-2 px-5 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink">
                          {fine.loan.copy.book.title}
                        </p>
                        <p className="text-xs text-muted">
                          {fine.type === "LATE" ? "Keterlambatan" : "Buku hilang"} ·{" "}
                          {formatDate(fine.createdAt)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-ink">
                          {formatRupiah(fine.amount)}
                        </p>
                        <p className="text-xs text-muted">
                          {fine.paid
                            ? `lunas${fine.paidAt ? ` ${formatDate(fine.paidAt)}` : ""}`
                            : "belum lunas"}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
                <Pagination
                  page={finesPage}
                  totalPages={finesTotalPages}
                  makeHref={(next) =>
                    `/my-loans?tab=fines${next > 1 ? `&fpage=${next}` : ""}`
                  }
                  className="px-5 pb-4"
                />
              </CardBody>
            </Card>
          )
        ) : null}
      </div>
    </div>
  );
}

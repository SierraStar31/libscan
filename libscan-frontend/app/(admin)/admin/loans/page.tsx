import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { MarkLostButton } from "@/components/domain/mark-lost-button";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { Stat } from "@/components/ui/stat";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { formatDate, formatRupiah } from "@/lib/format";
import {
  getLoanDetail,
  getLoanSummary,
  listLoans,
  type LoanFilter,
} from "@/lib/queries/admin";
import { cn } from "@/lib/cn";

export const instant = false;

export const metadata: Metadata = {
  title: "Pantau pinjaman",
};

const statusLabels: Record<string, string> = {
  ACTIVE: "Aktif",
  RETURNED: "Dikembalikan",
  LOST: "Hilang",
};

export default async function AdminLoansPage({
  searchParams,
}: PageProps<"/admin/loans">) {
  await connection();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const status =
    params.status === "active" || params.status === "returned" || params.status === "lost"
      ? params.status
      : undefined;
  const overdue = params.overdue === "true" || params.overdue === "1";
  const sort =
    params.sort === "borrowed_desc" || params.sort === "late_desc"
      ? params.sort
      : "due_asc";
  const page = Math.max(1, Number(params.page) || 1);
  const detailId = typeof params.detail === "string" ? params.detail : null;

  const filter: LoanFilter = {
    q: q || undefined,
    status,
    overdue,
    sort,
    page,
  };

  const [summary, result, detail] = await Promise.all([
    getLoanSummary(),
    listLoans(filter),
    detailId ? getLoanDetail(detailId) : Promise.resolve(null),
  ]);

  const makeHref = (nextPage: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (status) sp.set("status", status);
    if (overdue) sp.set("overdue", "true");
    if (sort !== "due_asc") sp.set("sort", sort);
    if (nextPage > 1) sp.set("page", String(nextPage));
    const query = sp.toString();
    return query ? `/admin/loans?${query}` : "/admin/loans";
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl tracking-tight text-ink">
          Pantau pinjaman
        </h1>
        <p className="mt-1 text-sm text-muted">
          Seluruh sirkulasi perpustakaan, termasuk pinjaman terlambat.
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <Stat
          label="Aktif"
          value={summary.active}
          href="/admin/loans?status=active"
          tone={status === "active" ? "brand" : "default"}
        />
        <Stat
          label="Terlambat"
          value={summary.overdue}
          href="/admin/loans?overdue=true"
          tone={summary.overdue > 0 ? "danger" : "default"}
        />
        <Stat
          label="Jatuh tempo hari ini"
          value={summary.dueToday}
          href="/admin/loans?status=active&sort=due_asc"
        />
        <Stat
          label="Dikembalikan 7 hari"
          value={summary.returnedLast7Days}
          href="/admin/loans?status=returned"
        />
        <Stat
          label="Hilang"
          value={summary.lost}
          href="/admin/loans?status=lost"
          tone={summary.lost > 0 ? "warning" : "default"}
        />
      </div>

      <form
        method="get"
        action="/admin/loans"
        className="grid gap-2 rounded-card border border-line bg-paper p-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_auto]"
      >
        <Field id="q" label="Cari pinjaman">
          <div className="relative">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            />
            <Input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Cari NIM, nama, judul, atau kode"
              className="pl-9"
            />
          </div>
        </Field>
        <Field id="status" label="Status">
          <Select id="status" name="status" defaultValue={status ?? ""}>
            <option value="">Semua status</option>
            <option value="active">Aktif</option>
            <option value="returned">Dikembalikan</option>
            <option value="lost">Hilang</option>
          </Select>
        </Field>
        <Field id="sort" label="Urutkan">
          <Select id="sort" name="sort" defaultValue={sort}>
            <option value="due_asc">Jatuh tempo terdekat</option>
            <option value="borrowed_desc">Terbaru dipinjam</option>
            <option value="late_desc">Terlama terlambat</option>
          </Select>
        </Field>
        <div className="flex items-end gap-2">
          <label className="flex h-11 items-center gap-2 rounded-field border border-line px-3 text-sm text-ink-soft">
            <input
              type="checkbox"
              name="overdue"
              value="true"
              defaultChecked={overdue}
              className="size-5 shrink-0 rounded-badge border-line accent-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2"
            />
            Terlambat
          </label>
          <button type="submit" className={buttonStyles("primary", "md")}>
            Terapkan
          </button>
        </div>
      </form>

      {result.items.length === 0 ? (
        <EmptyState
          title="Tidak ada pinjaman yang cocok"
          description="Ubah kata kunci atau filter status untuk melihat data lain."
          action={
            <Link href="/admin/loans" className={buttonStyles("secondary", "md")}>
              Hapus filter
            </Link>
          }
        />
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <THead>
                <TR>
                  <TH>Anggota</TH>
                  <TH>Judul</TH>
                  <TH>Kode</TH>
                  <TH>Pinjam</TH>
                  <TH>Jatuh tempo</TH>
                  <TH>Status</TH>
                  <TH>Tindakan</TH>
                </TR>
              </THead>
              <TBody>
                {result.items.map((loan) => {
                  const overdueRow = loan.status === "ACTIVE" && loan.daysLate > 0;
                  return (
                    <TR key={loan.id} tone={overdueRow ? "danger" : "default"}>
                      <TD>
                        <span className="font-medium text-ink">{loan.user.name}</span>
                        <br />
                        <span className="text-xs text-muted">{loan.user.nim ?? "-"}</span>
                      </TD>
                      <TD>{loan.copy.book.title}</TD>
                      <TD className="font-mono text-xs">{loan.copy.code}</TD>
                      <TD>{formatDate(loan.borrowedAt)}</TD>
                      <TD>
                        {formatDate(loan.dueDate)}
                        {overdueRow ? (
                          <p className="mt-0.5 text-xs font-medium text-danger">
                            Terlambat {loan.daysLate} hari, estimasi{" "}
                            {formatRupiah(loan.estimatedFine)}
                          </p>
                        ) : null}
                      </TD>
                      <TD>
                        <Badge
                          tone={
                            loan.status === "LOST"
                              ? "danger"
                              : loan.status === "RETURNED"
                                ? "neutral"
                                : overdueRow
                                  ? "danger"
                                  : "success"
                          }
                        >
                          {statusLabels[loan.status]}
                        </Badge>
                      </TD>
                      <TD>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/admin/loans?detail=${loan.id}#detail`}
                            className={buttonStyles("secondary", "sm")}
                          >
                            Detail
                          </Link>
                          {loan.status === "ACTIVE" ? (
                            <MarkLostButton
                              loanId={loan.id}
                              title={loan.copy.book.title}
                              memberName={loan.user.name}
                              price={loan.copy.book.price}
                            />
                          ) : null}
                        </div>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </div>

          <ul className="grid gap-2 md:hidden">
            {result.items.map((loan) => {
              const overdueRow = loan.status === "ACTIVE" && loan.daysLate > 0;
              return (
                <li
                  key={loan.id}
                  className={cn(
                    "rounded-card border border-line bg-paper p-3",
                    overdueRow && "border-danger/30 bg-danger-soft/50",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {loan.copy.book.title}
                      </p>
                      <p className="text-xs text-muted">
                        {loan.user.name} · {loan.user.nim ?? "-"}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-muted">
                        {loan.copy.code}
                      </p>
                    </div>
                    <Badge tone={loan.status === "LOST" ? "danger" : "neutral"}>
                      {statusLabels[loan.status]}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs text-ink-soft">
                    Pinjam {formatDate(loan.borrowedAt)} · jatuh tempo{" "}
                    {formatDate(loan.dueDate)}
                  </p>
                  {overdueRow ? (
                    <p className="mt-1 text-xs font-medium text-danger">
                      Terlambat {loan.daysLate} hari, estimasi{" "}
                      {formatRupiah(loan.estimatedFine)}
                    </p>
                  ) : null}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Link
                      href={`/admin/loans?detail=${loan.id}#detail`}
                      className={buttonStyles("secondary", "sm")}
                    >
                      Detail
                    </Link>
                    {loan.status === "ACTIVE" ? (
                      <MarkLostButton
                        loanId={loan.id}
                        title={loan.copy.book.title}
                        memberName={loan.user.name}
                        price={loan.copy.book.price}
                      />
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>

          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            makeHref={makeHref}
          />
        </>
      )}

      {detail ? (
        <section
          id="detail"
          className="scroll-mt-20 rounded-card border border-brand-700/25 bg-paper p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-base font-semibold text-ink">Detail pinjaman</h2>
            <Link
              href="/admin/loans"
              className="text-sm text-muted hover:text-brand-700"
            >
              Tutup
            </Link>
          </div>

          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted">Anggota</dt>
              <dd className="text-ink">
                {detail.user.name} ({detail.user.nim ?? "-"})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Buku</dt>
              <dd className="text-ink">{detail.copy.book.title}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Eksemplar</dt>
              <dd className="font-mono text-ink">{detail.copy.code}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Tanggal pinjam</dt>
              <dd className="text-ink">{formatDate(detail.borrowedAt)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Jatuh tempo</dt>
              <dd className="text-ink">{formatDate(detail.dueDate)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Perpanjangan</dt>
              <dd className="text-ink">{detail.renewCount} kali</dd>
            </div>
          </dl>

          <div className="mt-4">
            <h3 className="text-xs font-semibold text-muted">
              Linimasa
            </h3>
            <ol className="mt-2 space-y-1.5 border-l border-line pl-4 text-sm">
              <li className="text-ink-soft">
                Dipinjam {formatDate(detail.borrowedAt)}
              </li>
              {detail.renewCount > 0 ? (
                <li className="text-ink-soft">
                  Diperpanjang {detail.renewCount} kali
                </li>
              ) : null}
              {detail.returnedAt ? (
                <li className="text-ink-soft">
                  Dikembalikan {formatDate(detail.returnedAt)}
                  {detail.returnedBy ? `, diterima ${detail.returnedBy.name}` : ""}
                </li>
              ) : null}
              {detail.lostAt ? (
                <li className="text-ink-soft">
                  Ditandai hilang {formatDate(detail.lostAt)}
                  {detail.lostBy ? ` oleh ${detail.lostBy.name}` : ""}
                </li>
              ) : null}
              {detail.fine ? (
                <li className="text-ink-soft">
                  Denda {detail.fine.type === "LATE" ? "keterlambatan" : "buku hilang"}{" "}
                  {formatRupiah(detail.fine.amount)}
                  {detail.fine.paid
                    ? `, lunas${detail.fine.paidBy ? ` oleh ${detail.fine.paidBy.name}` : ""}`
                    : ", belum lunas"}
                </li>
              ) : null}
            </ol>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {detail.status === "ACTIVE" ? (
              <MarkLostButton
                loanId={detail.id}
                title={detail.copy.book.title}
                memberName={detail.user.name}
                price={detail.copy.book.price}
                size="md"
              />
            ) : null}
            <Link href="/admin/fines" className={buttonStyles("secondary", "md")}>
              Lihat denda
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}

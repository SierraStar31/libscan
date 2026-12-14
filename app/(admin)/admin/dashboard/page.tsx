import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { TrendChart } from "@/components/domain/trend-chart";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icons";
import { Stat } from "@/components/ui/stat";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/guard";
import { formatDate, formatRupiah, formatClock } from "@/lib/format";
import { getDashboard, type Period } from "@/lib/queries/dashboard";

export const instant = false;

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage({
  searchParams,
}: PageProps<"/admin/dashboard">) {
  const user = await requireRole(["STAFF", "ADMIN"]);
  await connection();
  const params = await searchParams;
  const period: Period =
    params.period === "7" ? 7 : params.period === "90" ? 90 : 30;

  const data = await getDashboard(period, user.role === "ADMIN");

  const makePeriodHref = (value: Period) => `/admin/dashboard?period=${value}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl tracking-tight text-ink">Dashboard</h1>
          <p className="mt-1 text-sm text-muted">
            Diperbarui pukul {formatClock(data.generatedAt)}.
          </p>
        </div>
        <Link
          href={`/admin/dashboard?period=${period}`}
          className={buttonStyles("secondary", "sm")}
        >
          <Icon name="clock" className="size-4" />
          Muat ulang
        </Link>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        <Stat
          label="Koleksi"
          value={data.collection.titles}
          hint={`${data.collection.copiesInCirculation} eksemplar beredar · ${data.collection.available} tersedia`}
          href="/admin/books"
        />
        <Stat
          label="Sirkulasi"
          value={data.circulation.activeLoans}
          hint={`${data.circulation.borrowedToday} dipinjam hari ini · ${data.circulation.returnedToday} kembali hari ini`}
          href="/admin/loans?status=active"
        />
        <Stat
          label="Denda"
          value={formatRupiah(data.fines.unpaidTotal)}
          hint={`${data.fines.unpaidCount} denda · ${data.fines.membersWithUnpaid} anggota`}
          href="/admin/fines"
          tone={data.fines.unpaidTotal > 0 ? "warning" : "default"}
        />
        <Stat
          label="Reservasi"
          value={data.reservations.waiting}
          hint={`${data.reservations.ready} siap diambil · ${data.reservations.readyExpiringIn24h} segera hangus`}
          href="/admin/loans"
        />
        {data.members ? (
          <Stat
            label="Anggota"
            value={data.members.active}
            hint={`${data.members.pending} menunggu verifikasi · ${data.members.newLast7Days} baru`}
            href="/admin/users"
          />
        ) : null}
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <Stat
          label="Terlambat"
          value={data.circulation.overdue}
          href="/admin/loans?overdue=true"
          tone={data.circulation.overdue > 0 ? "danger" : "default"}
        />
        <Stat
          label="Jatuh tempo hari ini"
          value={data.circulation.dueToday}
          href="/admin/loans?status=active&sort=due_asc"
        />
        <Stat
          label="Dilunasi 7 hari terakhir"
          value={formatRupiah(data.fines.paidLast7DaysTotal)}
          href="/admin/fines?tab=paid"
        />
      </div>

      <Card>
        <CardHeader
          title="Perlu perhatian"
          description="Tiga daftar teratas yang butuh tindakan petugas."
        />
        <CardBody className="grid gap-6 lg:grid-cols-3">
          <section>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">
                Pinjaman terlambat terlama
              </h3>
              <Link
                href="/admin/loans?overdue=true"
                className="text-xs font-medium text-brand-700 hover:underline"
              >
                Lihat semua
              </Link>
            </div>
            {data.attention.overdue.length === 0 ? (
              <p className="mt-2 text-sm text-muted">
                Tidak ada pinjaman yang terlambat.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {data.attention.overdue.map((item) => (
                  <li key={item.id} className="text-sm">
                    <p className="font-medium text-ink">{item.member}</p>
                    <p className="text-xs text-muted">
                      {item.title} · terlambat {item.daysLate} hari ·{" "}
                      {formatRupiah(item.estimatedFine)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">
                Jatuh tempo hari ini
              </h3>
              <Link
                href="/admin/loans?status=active&sort=due_asc"
                className="text-xs font-medium text-brand-700 hover:underline"
              >
                Lihat semua
              </Link>
            </div>
            {data.attention.dueToday.length === 0 ? (
              <p className="mt-2 text-sm text-muted">
                Tidak ada pinjaman yang jatuh tempo hari ini.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {data.attention.dueToday.map((item) => (
                  <li key={item.id} className="text-sm">
                    <p className="font-medium text-ink">{item.member}</p>
                    <p className="text-xs text-muted">{item.title}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">
                Reservasi segera hangus
              </h3>
              <Link
                href="/admin/loans"
                className="text-xs font-medium text-brand-700 hover:underline"
              >
                Lihat semua
              </Link>
            </div>
            {data.attention.expiring.length === 0 ? (
              <p className="mt-2 text-sm text-muted">
                Tidak ada reservasi yang mendekati batas ambil.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {data.attention.expiring.map((item) => (
                  <li key={item.id} className="text-sm">
                    <p className="font-medium text-ink">{item.title}</p>
                    <p className="text-xs text-muted">
                      Batas ambil {item.expiresAt ? formatDate(item.expiresAt) : "-"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Tren peminjaman"
          description="Jumlah pinjaman baru dan pengembalian per hari."
          action={
            <div className="flex gap-1">
              {([7, 30, 90] as Period[]).map((value) => (
                <Link
                  key={value}
                  href={makePeriodHref(value)}
                  aria-current={period === value ? "page" : undefined}
                  className={
                    period === value
                      ? "inline-flex min-h-11 items-center rounded-field bg-brand-700 px-3 text-xs font-medium text-white"
                      : "inline-flex min-h-11 items-center rounded-field border border-line px-3 text-xs text-ink-soft hover:bg-surface"
                  }
                >
                  {value} hari
                </Link>
              ))}
            </div>
          }
        />
        <CardBody>
          <TrendChart data={data.trend} />
        </CardBody>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Buku terpopuler" description={`${period} hari terakhir`} />
          <CardBody className="p-0">
            {data.topBooks.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted">
                Belum ada pinjaman pada periode ini.
              </p>
            ) : (
              <Table className="min-w-0">
                <THead>
                  <TR>
                    <TH>Judul</TH>
                    <TH>Pinjaman</TH>
                  </TR>
                </THead>
                <TBody>
                  {data.topBooks.map((book, index) => (
                    <TR key={`${book.title}-${index}`}>
                      <TD>
                        <span className="font-medium text-ink">{book.title}</span>
                        <br />
                        <span className="text-xs text-muted">{book.author}</span>
                      </TD>
                      <TD className="tabular-nums">{book.count}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Paling banyak diantre" />
          <CardBody className="p-0">
            {data.mostReserved.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted">
                Belum ada antrean reservasi.
              </p>
            ) : (
              <Table className="min-w-0">
                <THead>
                  <TR>
                    <TH>Judul</TH>
                    <TH>Antrean</TH>
                    <TH>Eksemplar</TH>
                  </TR>
                </THead>
                <TBody>
                  {data.mostReserved.map((item) => (
                    <TR key={item.bookId}>
                      <TD className="font-medium text-ink">{item.title}</TD>
                      <TD className="tabular-nums">{item.waiting}</TD>
                      <TD className="tabular-nums">{item.copies}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

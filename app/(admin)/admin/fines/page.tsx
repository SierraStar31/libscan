import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { PayFineButton } from "@/components/domain/pay-fine-button";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { Stat } from "@/components/ui/stat";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { TabLinks } from "@/components/ui/tabs";
import { payAllFinesAction } from "@/lib/actions/admin";
import { formatDate, formatRupiah } from "@/lib/format";
import { getFineSummary, listFines } from "@/lib/queries/admin";
import { prisma } from "@/lib/db";

export const instant = false;

export const metadata: Metadata = {
  title: "Kelola denda",
};

export default async function AdminFinesPage({
  searchParams,
}: PageProps<"/admin/fines">) {
  await connection();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const tab =
    params.tab === "paid" || params.tab === "all" ? params.tab : "unpaid";
  const type =
    params.type === "LATE" || params.type === "LOST" ? params.type : undefined;
  const page = Math.max(1, Number(params.page) || 1);

  const [summary, result, searchedMember] = await Promise.all([
    getFineSummary(),
    listFines({ q: q || undefined, paid: tab, type, page }),
    q
      ? prisma.user.findFirst({
          where: {
            OR: [
              { nim: { startsWith: q } },
              { name: { contains: q, mode: "insensitive" } },
            ],
          },
          select: { id: true, name: true, nim: true },
        })
      : Promise.resolve(null),
  ]);

  const searchedUnpaid = searchedMember
    ? await prisma.fine.aggregate({
        where: { paid: false, loan: { userId: searchedMember.id } },
        _sum: { amount: true },
        _count: { _all: true },
      })
    : null;

  const searchedTotal = searchedUnpaid?._sum.amount ?? 0;

  const makeHref = (nextPage: number) => {
    const sp = new URLSearchParams();
    sp.set("tab", tab);
    if (q) sp.set("q", q);
    if (type) sp.set("type", type);
    if (nextPage > 1) sp.set("page", String(nextPage));
    return `/admin/fines?${sp.toString()}`;
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl tracking-tight text-ink">Kelola denda</h1>
        <p className="mt-1 text-sm text-muted">
          Pelunasan dicatat tunai oleh petugas. Jumlah denda tidak bisa diubah.
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Total belum lunas"
          value={formatRupiah(summary.unpaidTotal)}
          tone={summary.unpaidTotal > 0 ? "warning" : "default"}
        />
        <Stat label="Jumlah denda" value={summary.unpaidCount} />
        <Stat label="Anggota berdenda" value={summary.membersWithUnpaid} />
        <Stat
          label="Dilunasi 7 hari terakhir"
          value={formatRupiah(summary.paidLast7DaysTotal)}
        />
      </div>

      {params.paid ? (
        <Alert tone="success">
          {Number(params.paid)} denda ditandai lunas.
        </Alert>
      ) : null}
      {params.error ? (
        <Alert tone="danger">Pelunasan gagal: {String(params.error)}</Alert>
      ) : null}

      <form
        method="get"
        action="/admin/fines"
        className="grid gap-2 rounded-card border border-line bg-paper p-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_auto]"
      >
        <input type="hidden" name="tab" value={tab} />
        <Field id="q" label="Cari anggota">
          <div className="relative">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            />
            <Input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Cari NIM atau nama"
              className="pl-9"
            />
          </div>
        </Field>
        <Field id="type" label="Jenis denda">
          <Select id="type" name="type" defaultValue={type ?? ""}>
            <option value="">Semua jenis</option>
            <option value="LATE">Keterlambatan</option>
            <option value="LOST">Buku hilang</option>
          </Select>
        </Field>
        <div className="flex items-end">
          <button type="submit" className={buttonStyles("primary", "md")}>
            Cari
          </button>
        </div>
        <Link
          href="/admin/fines"
          className={buttonStyles("ghost", "md", "self-end")}
        >
          Hapus filter
        </Link>
      </form>

      {searchedMember && searchedTotal > 0 ? (
        <Card>
          <CardHeader
            title={`${searchedMember.name}${searchedMember.nim ? ` (${searchedMember.nim})` : ""}`}
            description={`Total denda belum lunas ${formatRupiah(searchedTotal)}`}
            action={
              <form action={payAllFinesAction}>
                <input type="hidden" name="userId" value={searchedMember.id} />
                <button type="submit" className={buttonStyles("primary", "sm")}>
                  Lunasi semua
                </button>
              </form>
            }
          />
        </Card>
      ) : null}

      <TabLinks
        label="Status denda"
        current={`/admin/fines?tab=${tab}`}
        items={[
          { href: "/admin/fines?tab=unpaid", label: "Belum lunas" },
          { href: "/admin/fines?tab=paid", label: "Lunas" },
          { href: "/admin/fines?tab=all", label: "Semua" },
        ]}
      />

      {result.items.length === 0 ? (
        <EmptyState
          title="Tidak ada denda"
          description={
            tab === "unpaid"
              ? "Semua denda sudah lunas."
              : "Belum ada denda pada filter ini."
          }
        />
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <THead>
                <TR>
                  <TH>Anggota</TH>
                  <TH>Jenis</TH>
                  <TH>Judul</TH>
                  <TH>Nominal</TH>
                  <TH>Dibuat</TH>
                  <TH>Status</TH>
                  <TH>Tindakan</TH>
                </TR>
              </THead>
              <TBody>
                {result.items.map((fine) => (
                  <TR key={fine.id}>
                    <TD>
                      <span className="font-medium text-ink">
                        {fine.loan.user.name}
                      </span>
                      <br />
                      <span className="text-xs text-muted">
                        {fine.loan.user.nim ?? "-"}
                      </span>
                    </TD>
                    <TD>
                      {fine.type === "LATE" ? "Keterlambatan" : "Buku hilang"}
                    </TD>
                    <TD>{fine.loan.copy.book.title}</TD>
                    <TD className="font-medium text-ink">
                      {formatRupiah(fine.amount)}
                    </TD>
                    <TD>{formatDate(fine.createdAt)}</TD>
                    <TD>
                      {fine.paid ? (
                        <span className="text-xs text-muted">
                          Lunas
                          {fine.paidAt ? ` ${formatDate(fine.paidAt)}` : ""}
                          {fine.paidBy ? `, diterima ${fine.paidBy.name}` : ""}
                        </span>
                      ) : (
                        <Badge tone="danger">Belum lunas</Badge>
                      )}
                    </TD>
                    <TD>
                      {fine.paid ? (
                        <span className="text-xs text-muted">-</span>
                      ) : (
                        <PayFineButton
                          fineId={fine.id}
                          memberName={fine.loan.user.name}
                          memberNim={fine.loan.user.nim}
                          title={fine.loan.copy.book.title}
                          type={fine.type}
                          amount={fine.amount}
                        />
                      )}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>

          <ul className="grid gap-2 md:hidden">
            {result.items.map((fine) => (
              <li
                key={fine.id}
                className="rounded-card border border-line bg-paper p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">
                      {fine.loan.user.name}
                    </p>
                    <p className="text-xs text-muted">
                      {fine.loan.user.nim ?? "-"} ·{" "}
                      {fine.type === "LATE" ? "Keterlambatan" : "Buku hilang"}
                    </p>
                    <p className="mt-1 text-sm text-ink-soft">
                      {fine.loan.copy.book.title}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-ink">
                    {formatRupiah(fine.amount)}
                  </p>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-muted">
                    {fine.paid
                      ? `Lunas${fine.paidAt ? ` ${formatDate(fine.paidAt)}` : ""}`
                      : `Dibuat ${formatDate(fine.createdAt)}`}
                  </span>
                  {fine.paid ? null : (
                    <PayFineButton
                      fineId={fine.id}
                      memberName={fine.loan.user.name}
                      memberNim={fine.loan.user.nim}
                      title={fine.loan.copy.book.title}
                      type={fine.type}
                      amount={fine.amount}
                    />
                  )}
                </div>
              </li>
            ))}
          </ul>

          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            makeHref={makeHref}
          />
        </>
      )}
    </div>
  );
}

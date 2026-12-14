import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddCopiesButton } from "@/components/domain/add-copies";
import { ConfirmForm } from "@/components/domain/confirm-form";
import { Alert } from "@/components/ui/alert";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icons";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { deleteCopyAction, restoreBookAction } from "@/lib/actions/books";
import { requireRole } from "@/lib/auth/guard";
import { formatRupiah } from "@/lib/format";
import { getAdminBookDetail } from "@/lib/queries/admin";

export const instant = false;

export const metadata: Metadata = {
  title: "Detail judul",
};

const copyStatus: Record<string, { label: string; tone: BadgeTone }> = {
  AVAILABLE: { label: "Tersedia", tone: "success" },
  BORROWED: { label: "Dipinjam", tone: "warning" },
  RESERVED: { label: "Ditahan", tone: "info" },
  LOST: { label: "Hilang", tone: "danger" },
};

export default async function AdminBookDetailPage({
  params,
  searchParams,
}: PageProps<"/admin/books/[id]">) {
  const user = await requireRole(["STAFF", "ADMIN"]);
  const { id } = await params;
  const query = await searchParams;
  const book = await getAdminBookDetail(id);

  if (!book) notFound();

  return (
    <div className="space-y-4">
      <Link
        href="/admin/books"
        className="inline-flex items-center gap-2 text-sm text-muted hover:text-brand-700"
      >
        <Icon name="arrowLeft" className="size-4" />
        Kembali ke koleksi
      </Link>

      {query.saved === "1" ? (
        <Alert tone="success">Perubahan judul tersimpan.</Alert>
      ) : null}
      {query.deleted === "1" ? (
        <Alert tone="success">Eksemplar dihapus.</Alert>
      ) : null}
      {query.restored === "1" ? (
        <Alert tone="success">Judul ditampilkan kembali di katalog.</Alert>
      ) : null}
      {query.error ? <Alert tone="danger">{String(query.error)}</Alert> : null}

      <Card>
        <CardHeader
          title={book.title}
          description={`${book.author} · ${book.category}`}
          action={
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/admin/books/${book.id}/edit`}
                className={buttonStyles("secondary", "sm")}
              >
                Ubah
              </Link>
              {book.hidden ? (
                <ConfirmForm
                  action={restoreBookAction}
                  fields={{ bookId: book.id }}
                  triggerLabel="Tampilkan lagi"
                  title="Tampilkan judul"
                  description={`Tampilkan ${book.title} kembali di katalog?`}
                  confirmLabel="Tampilkan"
                  variant="primary"
                />
              ) : null}
            </div>
          }
        />
        <CardBody>
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted">ISBN</dt>
              <dd className="font-mono text-ink">{book.isbn ?? "Tidak tercatat"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Harga</dt>
              <dd className="text-ink">{formatRupiah(book.price)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Status</dt>
              <dd className="text-ink">
                {book.hidden ? "Disembunyikan" : "Tampil di katalog"}
              </dd>
            </div>
          </dl>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Eksemplar"
          description={`${book.copies.length} eksemplar terdaftar`}
          action={<AddCopiesButton bookId={book.id} />}
        />
        <CardBody className="p-0">
          {book.copies.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted">
              Belum ada eksemplar. Tambahkan minimal satu agar bisa dipinjam.
            </p>
          ) : (
            <Table className="min-w-[560px]">
              <THead>
                <TR>
                  <TH>Kode</TH>
                  <TH>Status</TH>
                  <TH>Riwayat pinjam</TH>
                  <TH>Cetak QR</TH>
                  <TH>Tindakan</TH>
                </TR>
              </THead>
              <TBody>
                {book.copies.map((copy) => {
                  const status = copyStatus[copy.status];
                  const deletable =
                    copy.status === "AVAILABLE" && copy._count.loans === 0;
                  return (
                    <TR key={copy.id}>
                      <TD className="font-mono text-xs">{copy.code}</TD>
                      <TD>
                        <Badge tone={status?.tone ?? "neutral"}>
                          {status?.label ?? copy.status}
                        </Badge>
                      </TD>
                      <TD>{copy._count.loans} kali</TD>
                      <TD>
                        {copy.qrPrintedAt ? (
                          <span className="text-xs text-ink-soft">
                            Sudah dicetak
                          </span>
                        ) : (
                          <span className="text-xs text-muted">Belum dicetak</span>
                        )}
                      </TD>
                      <TD>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/admin/qr-print?mode=manual&codes=${copy.code}`}
                            className={buttonStyles("secondary", "sm")}
                          >
                            QR
                          </Link>
                          {deletable ? (
                            <ConfirmForm
                              action={deleteCopyAction}
                              fields={{ copyId: copy.id, bookId: book.id }}
                              triggerLabel="Hapus"
                              title="Hapus eksemplar"
                              description={`Hapus eksemplar ${copy.code}? Kode tidak dipakai ulang.`}
                              confirmLabel="Hapus"
                            />
                          ) : (
                            <span className="text-xs text-muted">
                              Tidak bisa dihapus
                            </span>
                          )}
                        </div>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          )}
        </CardBody>
      </Card>

      <p className="text-xs text-muted">
        Judul yang sudah punya riwayat pinjaman hanya bisa disembunyikan, bukan
        dihapus permanen.
      </p>

      {user.role === "ADMIN" ? null : (
        <p className="text-xs text-muted">
          Penyembunyian judul hanya bisa dilakukan admin.
        </p>
      )}
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { PrintButton } from "@/components/domain/print-button";
import { MarkQrPrintedButton } from "@/components/domain/mark-qr-printed-button";
import { Alert } from "@/components/ui/alert";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { backendPath, serverJson } from "@/lib/api";
import { requireRole } from "@/lib/auth/guard";

export const instant = false;

export const metadata: Metadata = {
  title: "Cetak QR eksemplar",
};

const PER_PAGE = 36;

type Mode = "unprinted" | "title" | "manual";

export default async function QrPrintPage({
  searchParams,
}: PageProps<"/admin/qr-print">) {
  await requireRole(["STAFF", "ADMIN"]);
  const params = await searchParams;

  const mode: Mode =
    params.mode === "title" || params.mode === "manual" ? params.mode : "unprinted";
  const bookId = typeof params.bookId === "string" ? params.bookId : "";
  const codes = Array.isArray(params.codes)
    ? params.codes.map(String)
    : typeof params.codes === "string"
      ? [params.codes]
      : [];

  const query = new URLSearchParams();
  query.set("mode", mode);
  if (bookId) query.set("bookId", bookId);
  if (mode === "manual" && codes.length > 0) query.set("codes", codes.join(","));

  const [copiesResult, booksResult] = await Promise.all([
    serverJson<
      Array<{
        id: string;
        code: string;
        status: string;
        qrPrintedAt: string | null;
        book: { title: string; author: string };
      }>
    >(`/api/admin/copies?${query.toString()}`),
    serverJson<{ data: Array<{ id: string; title: string }> }>(
      "/api/admin/books?limit=100",
    ),
  ]);

  const copies = copiesResult ?? [];
  const books = (booksResult?.data ?? []).map((book) => ({
    id: book.id,
    title: book.title,
  }));

  const pages = Math.max(1, Math.ceil(copies.length / PER_PAGE));
  const lostCopies = copies.filter((copy) => copy.status === "LOST");

  return (
    <div className="space-y-5">
      <div className="no-print space-y-4">
        <div>
          <h1 className="font-serif text-2xl tracking-tight text-ink">
            Cetak QR eksemplar
          </h1>
          <p className="mt-1 text-sm text-muted">
            Satu QR berisi kode eksemplar. Cetak dengan skala 100% agar ukuran QR
            tepat.
          </p>
        </div>

        {params.printed ? (
          <Alert tone="success">
            {String(params.printed)} eksemplar ditandai sudah dicetak.
          </Alert>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/qr-print?mode=unprinted"
            className={buttonStyles(
              mode === "unprinted" ? "primary" : "secondary",
              "sm",
            )}
          >
            Eksemplar yang belum dicetak
          </Link>
          <Link
            href="/admin/qr-print?mode=title"
            className={buttonStyles(mode === "title" ? "primary" : "secondary", "sm")}
          >
            Semua eksemplar satu judul
          </Link>
          <Link
            href="/admin/qr-print?mode=manual"
            className={buttonStyles(mode === "manual" ? "primary" : "secondary", "sm")}
          >
            Pilih manual
          </Link>
        </div>

        {mode === "title" ? (
          <form
            method="get"
            action="/admin/qr-print"
            className="flex flex-wrap items-end gap-2 rounded-card border border-line bg-paper p-3"
          >
            <input type="hidden" name="mode" value="title" />
            <div className="min-w-64 flex-1">
              <label htmlFor="book" className="text-sm font-medium text-ink">
                Pilih judul
              </label>
              <Select id="book" name="bookId" defaultValue={bookId} className="mt-1.5">
                <option value="">Semua judul</option>
                {books.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.title}
                  </option>
                ))}
              </Select>
            </div>
            <button type="submit" className={buttonStyles("primary", "md")}>
              Tampilkan
            </button>
          </form>
        ) : null}

        {mode === "manual" ? (
          <form
            method="get"
            action="/admin/qr-print"
            className="rounded-card border border-line bg-paper p-3"
          >
            <input type="hidden" name="mode" value="manual" />
            <p className="text-sm font-medium text-ink">Pilih eksemplar</p>
            <div className="mt-2 grid max-h-64 gap-1 overflow-y-auto sm:grid-cols-2">
              {copies.map((copy) => (
                <label
                  key={copy.id}
                  className="flex items-center gap-2 rounded-field px-2 py-1.5 text-sm text-ink-soft hover:bg-surface"
                >
                  <input
                    type="checkbox"
                    name="codes"
                    value={copy.code}
                    defaultChecked
                    className="size-5 shrink-0 rounded-badge border-line accent-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2"
                  />
                  <span className="font-mono text-xs">{copy.code}</span>
                  <span className="truncate text-xs text-muted">
                    {copy.book.title}
                  </span>
                </label>
              ))}
            </div>
            <button type="submit" className={`${buttonStyles("primary", "md")} mt-3`}>
              Tampilkan pratinjau
            </button>
          </form>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-ink-soft">
            {copies.length} eksemplar terpilih, {pages} halaman A4
          </p>
          {lostCopies.length > 0 ? (
            <p className="text-sm font-medium text-warning">
              {lostCopies.length} eksemplar berstatus hilang ikut tercetak
            </p>
          ) : null}
        </div>

        {lostCopies.length > 0 ? (
          <Alert tone="warning">
            Eksemplar hilang tetap bisa dicetak untuk arsip. Pastikan tidak
            ditempel ulang ke rak.
          </Alert>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <PrintButton />
          <MarkQrPrintedButton codes={copies.map((copy) => copy.code)} />
          <p className="text-xs text-muted">
            Cetak dengan skala 100% (jangan &apos;sesuaikan ke halaman&apos;) agar
            ukuran QR tepat.
          </p>
        </div>
      </div>

      {copies.length === 0 ? (
        <Card className="no-print">
          <CardHeader
            title="Tidak ada eksemplar"
            description="Semua eksemplar pada pilihan ini sudah ditandai tercetak, atau belum ada eksemplar."
          />
          <CardBody>
            <Link href="/admin/books" className={buttonStyles("secondary", "md")}>
              Buka koleksi
            </Link>
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-6">
          {Array.from({ length: pages }).map((_, pageIndex) => {
            const slice = copies.slice(
              pageIndex * PER_PAGE,
              pageIndex * PER_PAGE + PER_PAGE,
            );
            return (
              <div
                key={pageIndex}
                className="print-sheet mx-auto w-full max-w-[210mm] rounded-card border border-line bg-paper p-4 shadow-sm"
              >
                <div className="qr-grid grid grid-cols-2 gap-[3mm] sm:grid-cols-4">
                  {slice.map((copy) => (
                    <div
                      key={copy.id}
                      className="flex flex-col items-center justify-center overflow-hidden rounded-badge border border-line px-1 py-1.5"
                      style={{ height: "30mm" }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={backendPath(`/api/qr/${copy.code}`)}
                        alt={`QR ${copy.code}`}
                        width={88}
                        height={88}
                        style={{ width: "22mm", height: "22mm" }}
                      />
                      <p className="mt-0.5 font-mono text-xs leading-tight text-ink">
                        {copy.code}
                      </p>
                      <p className="line-clamp-1 text-center text-xs leading-tight text-muted">
                        {copy.book.title}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

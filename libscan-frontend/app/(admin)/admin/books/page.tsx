import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmForm } from "@/components/domain/confirm-form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/guard";
import { formatRupiah } from "@/lib/format";
import {
  listAdminBooks,
  listCategoriesAdmin,
} from "@/lib/queries/admin";

export const instant = false;

export const metadata: Metadata = {
  title: "Koleksi",
};

export default async function AdminBooksPage({
  searchParams,
}: PageProps<"/admin/books">) {
  const user = await requireRole(["STAFF", "ADMIN"]);
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const category = typeof params.category === "string" ? params.category : "";
  const includeHidden = params.hidden === "1";
  const page = Math.max(1, Number(params.page) || 1);

  const [result, categories] = await Promise.all([
    listAdminBooks({
      q: q || undefined,
      category: category || undefined,
      includeHidden,
      page,
    }),
    listCategoriesAdmin(),
  ]);

  const isAdmin = user.role === "ADMIN";

  const makeHref = (nextPage: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (category) sp.set("category", category);
    if (includeHidden) sp.set("hidden", "1");
    if (nextPage > 1) sp.set("page", String(nextPage));
    const query = sp.toString();
    return query ? `/admin/books?${query}` : "/admin/books";
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl tracking-tight text-ink">Koleksi</h1>
          <p className="mt-1 text-sm text-muted">
            Judul, eksemplar, dan status cetak QR.
          </p>
        </div>
        <Link href="/admin/books/new" className={buttonStyles("primary", "md")}>
          <Icon name="plus" className="size-4" />
          Tambah Judul
        </Link>
      </div>

      {params.hidden === "1" ? (
        <Alert tone="success">Judul disembunyikan dari katalog.</Alert>
      ) : null}

      <form
        method="get"
        action="/admin/books"
        className="grid gap-2 rounded-card border border-line bg-paper p-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_auto_auto]"
      >
        <Field id="q" label="Cari judul">
          <div className="relative">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            />
            <Input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Cari judul, penulis, atau ISBN"
              className="pl-9"
            />
          </div>
        </Field>
        <Field id="category" label="Kategori">
          <Select id="category" name="category" defaultValue={category}>
            <option value="">Semua kategori</option>
            {categories.map((item) => (
              <option key={item.category} value={item.category}>
                {item.category}
              </option>
            ))}
          </Select>
        </Field>
        {isAdmin ? (
          <label className="flex h-11 items-center gap-2 self-end rounded-field border border-line px-3 text-sm text-ink-soft">
            <input
              type="checkbox"
              name="hidden"
              value="1"
              defaultChecked={includeHidden}
              className="size-5 shrink-0 rounded-badge border-line accent-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2"
            />
            Tampilkan yang tersembunyi
          </label>
        ) : (
          <span />
        )}
        <button
          type="submit"
          className={buttonStyles("primary", "md", "self-end")}
        >
          Terapkan
        </button>
      </form>

      {result.items.length === 0 ? (
        <EmptyState
          title="Belum ada judul"
          description="Tambahkan judul baru untuk mulai mengisi koleksi."
          action={
            <Link href="/admin/books/new" className={buttonStyles("primary", "md")}>
              Tambah Judul
            </Link>
          }
        />
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <THead>
                <TR>
                  <TH>Judul</TH>
                  <TH>Kategori</TH>
                  <TH>Harga</TH>
                  <TH>Eksemplar</TH>
                  <TH>Tindakan</TH>
                </TR>
              </THead>
              <TBody>
                {result.items.map((book) => (
                  <TR key={book.id}>
                    <TD>
                      <span className="font-medium text-ink">{book.title}</span>
                      <br />
                      <span className="text-xs text-muted">{book.author}</span>
                      {book.hidden ? (
                        <span className="ml-2">
                          <Badge tone="warning">Disembunyikan</Badge>
                        </span>
                      ) : null}
                    </TD>
                    <TD>{book.category}</TD>
                    <TD>{formatRupiah(book.price)}</TD>
                    <TD>
                      <span className="text-xs text-muted">
                        total {book.total} · tersedia {book.AVAILABLE} · dipinjam{" "}
                        {book.BORROWED} · ditahan {book.RESERVED} · hilang{" "}
                        {book.LOST}
                      </span>
                    </TD>
                    <TD>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          href={`/admin/books/${book.id}`}
                          className={buttonStyles("secondary", "sm")}
                        >
                          Detail
                        </Link>
                        <Link
                          href={`/admin/books/${book.id}/edit`}
                          className={buttonStyles("ghost", "sm")}
                        >
                          Ubah
                        </Link>
                        {isAdmin && !book.hidden ? (
                          <ConfirmForm
                            method="post"
                            path={`/admin/books/${book.id}/hide`}
                            triggerLabel="Hapus"
                            title="Sembunyikan judul"
                            description={`Sembunyikan ${book.title} dari katalog? Data pinjaman lama tetap tersimpan.`}
                            confirmLabel="Sembunyikan"
                            redirectTo="/admin/books?hidden=1"
                          />
                        ) : null}
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>

          <ul className="grid gap-2 md:hidden">
            {result.items.map((book) => (
              <li key={book.id} className="rounded-card border border-line bg-paper p-3">
                <p className="text-sm font-semibold text-ink">{book.title}</p>
                <p className="text-xs text-muted">
                  {book.author} · {book.category}
                </p>
                <p className="mt-1 text-xs text-ink-soft">
                  {formatRupiah(book.price)} · total {book.total} · tersedia{" "}
                  {book.AVAILABLE}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Link
                    href={`/admin/books/${book.id}`}
                    className={buttonStyles("secondary", "sm")}
                  >
                    Detail
                  </Link>
                  <Link
                    href={`/admin/books/${book.id}/edit`}
                    className={buttonStyles("ghost", "sm")}
                  >
                    Ubah
                  </Link>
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

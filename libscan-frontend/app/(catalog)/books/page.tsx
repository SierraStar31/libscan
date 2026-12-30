import type { Metadata } from "next";
import Link from "next/link";
import { BookCard } from "@/components/domain/book-card";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import {
  listBooks,
  listCategories,
  parseSort,
  type BookSort,
} from "@/lib/queries/books";
import { cn } from "@/lib/cn";
import { DismissibleBanner } from "@/components/domain/dismissible-banner";
import { getSessionUser } from "@/lib/auth/guard";
import { getMyLoanSummary } from "@/lib/queries/loans";

export const instant = false;

export const metadata: Metadata = {
  title: "Katalog buku",
};

const sortLabels: Record<BookSort, string> = {
  title_asc: "Judul A-Z",
  title_desc: "Judul Z-A",
  newest: "Terbaru ditambahkan",
};

export default async function BooksPage({ searchParams }: PageProps<"/books">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const category = typeof params.category === "string" ? params.category : "";
  const availableOnly = params.available === "1";
  const sort = parseSort(typeof params.sort === "string" ? params.sort : undefined);
  const page = Math.max(1, Number(params.page) || 1);

  const user = await getSessionUser();
  const [result, categories, summary] = await Promise.all([
    listBooks({ q, category: category || undefined, availableOnly, sort, page }),
    listCategories(),
    user ? getMyLoanSummary() : Promise.resolve(null),
  ]);

  const hasFilter = Boolean(q || category || availableOnly);
  const pageQuery = new URLSearchParams(
    Object.entries({ q, category, available: availableOnly ? "1" : "", sort: sort === "title_asc" ? "" : sort })
      .filter(([, v]) => v)
      .map(([k, v]) => [k, String(v)]),
  ).toString();

  const makeHref = (nextPage: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (category) sp.set("category", category);
    if (availableOnly) sp.set("available", "1");
    if (sort !== "title_asc") sp.set("sort", sort);
    if (nextPage > 1) sp.set("page", String(nextPage));
    const query = sp.toString();
    return query ? `/books?${query}` : "/books";
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      {summary?.blockedFromBorrowing ? (
        <div className="-mx-4 mb-5 sm:-mx-6">
          <DismissibleBanner
            id="borrow-blocked"
            message={
              summary.overdueCount > 0
                ? `${summary.overdueCount} buku lewat jatuh tempo.`
                : `Denda belum lunas ${summary.unpaidFineCount} tagihan.`
            }
            href="/my-loans"
            linkLabel="Lihat pinjaman"
          />
        </div>
      ) : null}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl tracking-tight text-ink">
            Katalog buku
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Cari judul, penulis, atau ISBN. Ketersediaan dihitung dari eksemplar
            fisik.
          </p>
        </div>
        <p className="text-sm text-muted">
          {result.total} judul ditemukan
        </p>
      </div>

      <form
        method="get"
        action="/books"
        className="mt-6 grid gap-3 rounded-card border border-line bg-paper p-4 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_auto]"
      >
        <Field id="q" label="Cari buku">
          <div className="relative">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            />
            <Input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Judul, penulis, atau ISBN"
              className="pl-9"
            />
          </div>
        </Field>

        <Field id="category" label="Kategori">
          <Select id="category" name="category" defaultValue={category}>
            <option value="">Semua kategori</option>
            {categories.map((item) => (
              <option key={item.category} value={item.category}>
                {item.category} ({item.count})
              </option>
            ))}
          </Select>
        </Field>

        <Field id="sort" label="Urutkan">
          <Select id="sort" name="sort" defaultValue={sort}>
            {(Object.keys(sortLabels) as BookSort[]).map((value) => (
              <option key={value} value={value}>
                {sortLabels[value]}
              </option>
            ))}
          </Select>
        </Field>

        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-1">
          <label className="flex h-11 items-center gap-2 rounded-field border border-line px-3 text-sm text-ink-soft">
            <input
              type="checkbox"
              name="available"
              value="1"
              defaultChecked={availableOnly}
              className="size-5 shrink-0 rounded-badge border-line accent-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2"
            />
            Hanya yang tersedia
          </label>
          <button type="submit" className={buttonStyles("primary", "md")}>
            Terapkan
          </button>
        </div>
      </form>

      {hasFilter ? (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <span className="text-muted">Filter aktif</span>
          <Link
            href="/books"
            className="font-medium text-brand-700 underline-offset-4 hover:underline"
          >
            Hapus filter
          </Link>
        </div>
      ) : null}

      <div className="mt-6">
        {result.items.length === 0 ? (
          <EmptyState
            title="Tidak ada buku yang cocok"
            description="Coba kata kunci lain, atau hapus filter kategori dan ketersediaan."
            action={
              hasFilter ? (
                <Link href="/books" className={buttonStyles("secondary", "md")}>
                  Hapus filter
                </Link>
              ) : null
            }
          />
        ) : (
          <div className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3")}>
            {result.items.map((book) => (
              <BookCard key={book.id} book={book} from={pageQuery} />
            ))}
          </div>
        )}
      </div>

      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        makeHref={makeHref}
        className="mt-8 justify-center"
      />
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AvailabilityBadge } from "@/components/domain/availability-badge";
import { ReserveButton } from "@/components/domain/reserve-button";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icons";
import { getSessionUser } from "@/lib/auth/guard";
import { getBookDetail } from "@/lib/queries/books";
import {
  getReservationEligibility,
  reservationBlockMessage,
} from "@/lib/queries/reservations";

export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/books/[id]">): Promise<Metadata> {
  const { id } = await params;
  const book = await getBookDetail(id);
  return { title: book ? book.title : "Buku tidak ditemukan" };
}

export default async function BookDetailPage({ params, searchParams }: PageProps<"/books/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const backHref =
    typeof sp.from === "string" && sp.from ? `/books?${sp.from}` : "/books";
  const [book, user] = await Promise.all([getBookDetail(id), getSessionUser()]);

  if (!book) notFound();

  const circulating = book.borrowed + book.reserved;
  const eligibility =
    user && book.available === 0 && circulating > 0
      ? await getReservationEligibility(user.id, book.id)
      : null;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <Link
        href={backHref}
        className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-brand-700"
      >
        <Icon name="arrowLeft" className="size-4" />
        Kembali ke katalog
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <p className="text-xs font-medium text-muted">
            {book.category}
          </p>
          <h1 className="mt-2 font-serif text-3xl leading-tight tracking-tight text-ink">
            {book.title}
          </h1>
          <p className="mt-2 text-base text-ink-soft">{book.author}</p>

          <div className="mt-4">
            <AvailabilityBadge
              available={book.available}
              borrowed={book.borrowed}
              reserved={book.reserved}
              waiting={book.waiting}
            />
          </div>

          <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">Kategori</dt>
              <dd className="mt-0.5 font-medium text-ink">{book.category}</dd>
            </div>
            <div>
              <dt className="text-muted">ISBN</dt>
              <dd className="mt-0.5 font-mono text-ink">
                {book.isbn ?? "Tidak tercatat"}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Total eksemplar</dt>
              <dd className="mt-0.5 font-medium text-ink">{book.total}</dd>
            </div>
            <div>
              <dt className="text-muted">Antrean reservasi</dt>
              <dd className="mt-0.5 font-medium text-ink">
                {book.waiting > 0 ? `${book.waiting} anggota menunggu` : "Tidak ada antrean"}
              </dd>
            </div>
          </dl>

          <Card className="mt-6">
            <CardHeader title="Rincian eksemplar" />
            <CardBody>
              <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                {[
                  { label: "Tersedia", value: book.available },
                  { label: "Dipinjam", value: book.borrowed },
                  { label: "Ditahan", value: book.reserved },
                  { label: "Hilang", value: book.lost },
                ].map((item) => (
                  <div key={item.label}>
                    <dt className="text-muted">{item.label}</dt>
                    <dd className="mt-0.5 text-lg font-semibold tabular-nums text-ink">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </CardBody>
          </Card>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardHeader title="Mau pinjam buku ini?" />
            <CardBody className="space-y-4">
              {book.available > 0 ? (
                <>
                  <p className="text-sm leading-relaxed text-ink-soft">
                    Ambil bukunya di rak, lalu pindai QR di sampul atau punggung
                    buku dari halaman Pindai.
                  </p>
                  <Link
                    href={user ? "/scan" : `/login?next=/books/${book.id}`}
                    className={`${buttonStyles("primary", "md")} w-full`}
                  >
                    {user ? "Buka halaman Pindai" : "Masuk untuk meminjam"}
                  </Link>
                  <p className="text-xs text-muted">
                    Tersedia {book.available} dari {book.total} eksemplar.
                  </p>
                </>
              ) : circulating > 0 ? (
                <>
                  <p className="text-sm leading-relaxed text-ink-soft">
                    Semua eksemplar sedang dipinjam. Kamu akan mengantre dan
                    dihubungi lewat halaman Reservasi Saya saat buku siap diambil.
                  </p>
                  <ReserveButton
                    bookId={book.id}
                    loggedIn={Boolean(user)}
                    canReserve={eligibility?.canReserve ?? false}
                    reason={
                      eligibility?.reason
                        ? reservationBlockMessage[eligibility.reason]
                        : null
                    }
                  />
                </>
              ) : (
                <>
                  <p className="text-sm leading-relaxed text-ink-soft">
                    Tidak ada eksemplar yang beredar untuk judul ini. Reservasi
                    belum dibuka.
                  </p>
                  <Badge tone="neutral">Tidak tersedia</Badge>
                </>
              )}
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}

import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { CancelReservationButton } from "@/components/domain/cancel-reservation";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TabLinks } from "@/components/ui/tabs";
import { requireUser } from "@/lib/auth/guard";
import { formatDate, formatDayAndDate } from "@/lib/format";
import { listMyReservations } from "@/lib/queries/reservations";
import { expireStaleReservations } from "@/lib/services/reservation-queue";

export const instant = false;

export const metadata: Metadata = {
  title: "Reservasi Saya",
};

const historyLabels: Record<string, string> = {
  FULFILLED: "Terpenuhi",
  EXPIRED: "Hangus",
  CANCELLED: "Dibatalkan",
};

export default async function MyReservationsPage({
  searchParams,
}: PageProps<"/my-reservations">) {
  const user = await requireUser();
  await connection();
  const params = await searchParams;
  const tab = params.tab === "history" ? "history" : "active";

  await expireStaleReservations();
  const { active, history } = await listMyReservations(user.id);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
      <h1 className="font-serif text-3xl tracking-tight text-ink">
        Reservasi Saya
      </h1>
      <p className="mt-1.5 text-sm text-muted">
        Antrean buku yang sedang dipinjam anggota lain.
      </p>

      {params.created === "1" ? (
        <Alert tone="success" className="mt-4">
          Reservasi tercatat. Posisi antreanmu tampil di bawah.
        </Alert>
      ) : null}
      {params.cancelled === "1" ? (
        <Alert tone="info" className="mt-4">
          Reservasi dibatalkan.
        </Alert>
      ) : null}
      {params.error === "not-cancellable" ? (
        <Alert tone="danger" className="mt-4">
          Reservasi ini tidak bisa dibatalkan lagi.
        </Alert>
      ) : null}

      <TabLinks
        label="Bagian reservasi"
        current={`/my-reservations?tab=${tab}`}
        items={[
          { href: "/my-reservations?tab=active", label: "Aktif", count: active.length },
          { href: "/my-reservations?tab=history", label: "Riwayat" },
        ]}
        className="mt-6"
      />

      <div className="mt-5">
        {tab === "active" ? (
          active.length === 0 ? (
            <EmptyState
              title="Belum ada reservasi"
              description="Reservasi hanya bisa dibuat saat semua eksemplar sebuah judul sedang dipinjam."
              action={
                <Link href="/books" className={buttonStyles("primary", "md")}>
                  Cari buku
                </Link>
              }
            />
          ) : (
            <div className="grid gap-3">
              {active.map((item) => (
                <article
                  key={item.id}
                  className="rounded-card border border-line bg-paper p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-ink">
                        {item.book.title}
                      </h3>
                      <p className="text-sm text-ink-soft">{item.book.author}</p>
                    </div>
                    <Badge tone={item.status === "READY" ? "success" : "warning"}>
                      {item.status === "READY" ? "Siap diambil" : "Menunggu"}
                    </Badge>
                  </div>

                  {item.status === "WAITING" ? (
                    <p className="mt-3 text-sm text-ink-soft">
                      Antrean ke-{item.position ?? 1}
                    </p>
                  ) : (
                    <div className="mt-3 space-y-1 text-sm text-ink-soft">
                      {item.copy ? (
                        <p>
                          Kode eksemplar:{" "}
                          <span className="font-mono text-ink">{item.copy.code}</span>
                        </p>
                      ) : null}
                      {item.expiresAt ? (
                        <p className="font-medium text-ink">
                          Ambil sebelum {formatDayAndDate(item.expiresAt)}, 23.59
                        </p>
                      ) : null}
                      <p className="text-xs text-muted">
                        Pindai QR eksemplar ini di tab Pindai.
                      </p>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {item.status === "READY" ? (
                      <Link href="/scan" className={buttonStyles("primary", "sm")}>
                        Pindai
                      </Link>
                    ) : null}
                    <CancelReservationButton
                      reservationId={item.id}
                      title={item.book.title}
                      status={item.status === "READY" ? "READY" : "WAITING"}
                    />
                  </div>
                </article>
              ))}
            </div>
          )
        ) : null}

        {tab === "history" ? (
          history.length === 0 ? (
            <EmptyState
              title="Belum ada riwayat reservasi"
              description="Reservasi yang selesai, dibatalkan, atau hangus akan tercatat di sini."
            />
          ) : (
            <Card>
              <CardHeader title="Riwayat reservasi" />
              <CardBody className="p-0">
                <ul className="divide-y divide-line">
                  {history.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-start justify-between gap-2 px-5 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink">
                          {item.book.title}
                        </p>
                        <p className="text-xs text-muted">
                          Dibuat {formatDate(item.createdAt)}
                        </p>
                      </div>
                      <Badge
                        tone={
                          item.status === "FULFILLED"
                            ? "success"
                            : item.status === "EXPIRED"
                              ? "warning"
                              : "neutral"
                        }
                      >
                        {historyLabels[item.status] ?? item.status}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          )
        ) : null}
      </div>
    </div>
  );
}

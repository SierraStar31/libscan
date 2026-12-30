"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { isValidCopyCode } from "@/lib/copy-code";
import { http, toApiError } from "@/lib/http";
import { CalendarLink } from "@/components/domain/calendar-link";
import { Alert } from "@/components/ui/alert";
import { copyStatus } from "@/lib/copy-status";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { useQrScanner } from "@/lib/use-qr-scanner";
import { formatLongDate } from "@/lib/format";

type Preview = {
  code: string;
  status: string;
  title: string;
  author: string;
  bookId: string;
  canBorrow: boolean;
  blockedReason: string | null;
  quota: { active: number; max: number };
};

type Borrowed = {
  id: string;
  title: string;
  code: string;
  borrowedAt: string;
  dueDate: string;
  quota: { active: number; max: number };
};

const blockedLabels: Record<string, string> = {
  COPY_NOT_AVAILABLE: "Buku ini sedang dipinjam",
  COPY_RESERVED_FOR_OTHER: "Eksemplar ini sedang ditahan untuk anggota lain",
  COPY_LOST: "Eksemplar ini tercatat hilang",
  BORROWED_BY_YOU: "Buku ini sedang kamu pinjam",
  HAS_UNPAID_FINE: "Masih ada denda belum lunas. Bayar denda ke petugas.",
  HAS_OVERDUE_LOAN: "Ada pinjaman yang lewat jatuh tempo. Kembalikan dulu.",
  LOAN_LIMIT_REACHED: "Batas pinjaman aktif sudah tercapai",
  ALREADY_BORROWING_TITLE: "Kamu sedang meminjam judul yang sama",
};

const suggestionByCode: Record<string, string | null> = {
  COPY_NOT_AVAILABLE: "reserve",
  BORROWED_BY_YOU: "my-loans",
  HAS_UNPAID_FINE: "pay-fine",
  HAS_OVERDUE_LOAN: "my-loans",
  LOAN_LIMIT_REACHED: "my-loans",
  ALREADY_BORROWING_TITLE: "my-loans",
};

export function ScanFlow() {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [manual, setManual] = useState("");
  const [borrowing, setBorrowing] = useState(false);
  const [borrowError, setBorrowError] = useState<string | null>(null);
  const [borrowSuggestion, setBorrowSuggestion] = useState<string | null>(null);
  const [borrowed, setBorrowed] = useState<Borrowed | null>(null);

  const checkCode = useCallback(async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    setScanError(null);
    setBorrowError(null);

    if (!isValidCopyCode(code)) {
      setScanError("QR ini bukan kode buku perpustakaan");
      return;
    }

    setChecking(true);
    try {
      const response = await http.get<
        | { found: false; reason?: string }
        | {
            found: true;
            copy: { code: string; status: string; title: string; author: string; bookId: string };
            canBorrow: boolean;
            blockedReason: string | null;
            quota: { active: number; max: number };
          }
      >(`/copies/${code}`);

      const result = response.data;
      if (!result.found) {
        setScanError(
          result.reason === "LOGIN_REQUIRED"
            ? "Masuk dulu untuk meminjam buku"
            : "Buku tidak ditemukan",
        );
        return;
      }

      setPreview({
        code: result.copy.code,
        status: result.copy.status,
        title: result.copy.title,
        author: result.copy.author,
        bookId: result.copy.bookId,
        canBorrow: result.canBorrow,
        blockedReason: result.blockedReason,
        quota: result.quota,
      });
    } catch (error) {
      setScanError(
        toApiError(error).code === "UNAUTHORIZED"
          ? "Masuk dulu untuk meminjam buku"
          : "Status tidak pasti. Periksa halaman Pinjaman Saya sebelum mencoba lagi.",
      );
    } finally {
      setChecking(false);
    }
  }, []);

  const borrow = useCallback(async (code: string) => {
    setBorrowing(true);
    setBorrowError(null);
    setBorrowSuggestion(null);
    try {
      const response = await http.post<{
        ok: true;
        loan: { id: string; title: string; code: string; borrowedAt: string; dueDate: string };
        quota: { active: number; max: number };
      }>("/loans/borrow", { code });

      setBorrowed({ ...response.data.loan, quota: response.data.quota });
    } catch (error) {
      const apiError = toApiError(error);
      setBorrowError(apiError.message);
      setBorrowSuggestion(suggestionByCode[apiError.code] ?? null);
    } finally {
      setBorrowing(false);
    }
  }, []);

  const { videoRef, canvasRef, status: camera } = useQrScanner((code) => {
    void checkCode(code);
  }, !preview && !borrowed);

  if (borrowed) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-8">
        <div className="rounded-card border border-line bg-paper p-1.5">
          <div className="rounded-field border border-brand-700/25 px-5 py-6">
            <p className="text-xs font-medium text-muted">Bukti peminjaman</p>
            <h1 className="mt-2 text-xl font-semibold leading-snug text-ink">
              {borrowed.title}
            </h1>
            <p className="mt-1 font-mono text-sm text-muted">{borrowed.code}</p>

            <dl className="mt-5 space-y-2 border-t border-dashed border-line pt-4 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Tanggal pinjam</dt>
                <dd className="text-ink">{formatLongDate(borrowed.borrowedAt)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Jatuh tempo</dt>
                <dd className="font-semibold text-brand-700">
                  {formatLongDate(borrowed.dueDate)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Kuota pinjaman</dt>
                <dd className="text-ink">
                  {borrowed.quota.active} dari {borrowed.quota.max} buku
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-4 grid gap-2">
          <CalendarLink
            loanId={borrowed.id}
            title={borrowed.title}
            code={borrowed.code}
            dueDate={borrowed.dueDate}
            size="md"
          />
          <Link href="/my-loans" className={buttonStyles("secondary", "md")}>
            Lihat Pinjaman Saya
          </Link>
          <Button onClick={() => window.location.reload()}>Pindai buku lain</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-6">
      <h1 className="font-serif text-2xl tracking-tight text-ink">Pindai buku</h1>
      <p className="mt-1 text-sm text-muted">
        Arahkan kamera ke QR di sampul dalam buku, atau ketik kodenya.
      </p>

      <div className="mt-4 overflow-hidden rounded-card border border-line bg-ink">
        <div className="relative aspect-square w-full">
          <video
            ref={videoRef}
            className="absolute inset-0 h-full w-full object-cover"
            muted
            playsInline
          />
          <canvas ref={canvasRef} className="hidden" />
          {camera === "active" ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="size-2/3 rounded-field border-2 border-white/80" />
            </div>
          ) : null}
          {camera !== "active" ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-sm">
              {camera === "starting" ? (
                <p className="text-white/85">Meminta izin kamera...</p>
              ) : null}
              {camera === "denied" ? (
                <>
                  <Icon name="alert" className="size-6 text-white/70" />
                  <p className="font-medium text-white">Kamera tidak aktif</p>
                  <p className="text-xs text-white/70">
                    Izinkan akses kamera di pengaturan browser, lalu muat ulang.
                    Kamu tetap bisa mengetik kode buku di bawah.
                  </p>
                </>
              ) : null}
              {camera === "insecure" ? (
                <>
                  <Icon name="alert" className="size-6 text-white/70" />
                  <p className="font-medium text-white">Buka lewat HTTPS</p>
                  <p className="text-xs text-white/70">
                    Kamera hanya aktif pada HTTPS atau localhost. Ketik kode buku
                    secara manual.
                  </p>
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <form
        className="mt-4 flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void checkCode(manual);
        }}
      >
        <div className="flex-1">
          <label htmlFor="manual-code" className="text-sm font-medium text-ink">
            Atau ketik kode buku
          </label>
          <Input
            id="manual-code"
            value={manual}
            onChange={(event) => setManual(event.target.value)}
            placeholder="BK-000123"
            className="mt-1.5 font-mono uppercase"
            autoComplete="off"
          />
        </div>
        <Button type="submit" disabled={checking}>
          {checking ? "..." : "Cek"}
        </Button>
      </form>

      {scanError ? (
        <Alert tone="danger" className="mt-3">
          {scanError}
        </Alert>
      ) : null}

      {preview ? (
        <Card className="mt-4">
          <CardHeader title="Pratinjau buku" />
          <CardBody className="space-y-3">
            <div>
              <p className="text-base font-semibold text-ink">{preview.title}</p>
              <p className="text-sm text-ink-soft">{preview.author}</p>
              <p className="mt-1 font-mono text-xs text-muted">{preview.code}</p>
            </div>

            <p className="text-sm text-ink-soft">
              Status eksemplar:{" "}
              <span className="font-medium text-ink">
                {copyStatus[preview.status]?.label ?? preview.status}
              </span>
            </p>

            <p className="text-xs text-muted">
              Kamu meminjam {preview.quota.active} dari {preview.quota.max} buku
            </p>

            <Button
              type="button"
              onClick={() => void borrow(preview.code)}
              size="lg"
              className="w-full"
              disabled={!preview.canBorrow || borrowing}
            >
              {borrowing ? "Memproses..." : "Pinjam"}
            </Button>

            {!preview.canBorrow && preview.blockedReason ? (
              <p className="text-sm text-danger">
                {blockedLabels[preview.blockedReason] ?? preview.blockedReason}
              </p>
            ) : null}

            {borrowError ? (
              <div className="space-y-2">
                <Alert tone="danger">{borrowError}</Alert>
                <div className="flex flex-wrap gap-2">
                  {borrowSuggestion === "reserve" ? (
                    <Link
                      href={`/books/${preview.bookId}`}
                      className={buttonStyles("secondary", "sm")}
                    >
                      Reservasi buku ini
                    </Link>
                  ) : null}
                  {borrowSuggestion === "my-loans" ? (
                    <Link href="/my-loans" className={buttonStyles("secondary", "sm")}>
                      Pinjaman Saya
                    </Link>
                  ) : null}
                  {borrowSuggestion === "pay-fine" ? (
                    <p className="text-xs text-muted">
                      Bayar denda ke petugas perpustakaan, lalu coba lagi.
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => {
                setPreview(null);
                setManual("");
              }}
              className="inline-flex min-h-11 items-center text-sm font-medium text-brand-700 underline-offset-4 hover:underline"
            >
              Ganti buku
            </button>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}

"use client";

import { useCallback, useRef, useState } from "react";
import { http, toApiError } from "@/lib/http";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { useQrScanner } from "@/lib/use-qr-scanner";
import { cn } from "@/lib/cn";
import { formatDate, formatRupiah } from "@/lib/format";

type ReturnResult = {
  memberName: string;
  memberNim: string | null;
  title: string;
  code: string;
  dueDate: string;
  returnedAt: string;
  daysLate: number;
  fine: number;
  outcome: "late" | "reserved" | "available";
  reservedFor: string | null;
};

type ReturnState = {
  error?: string;
  result?: ReturnResult;
};

type SessionEntry = {
  key: string;
  title: string;
  memberName: string;
  fine: number;
};

export function ReturnFlow() {
  const [state, setState] = useState<ReturnState>({});
  const [pending, setPending] = useState(false);
  const [code, setCode] = useState("");
  const [acknowledged, setAcknowledged] = useState<string | null>(null);
  const [session, setSession] = useState<SessionEntry[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const result = state.result;
  const key = result ? `${result.code}-${result.returnedAt}` : null;
  const showResult = Boolean(result && key !== acknowledged);

  const submit = useCallback(async (value: string) => {
    const trimmed = value.trim().toUpperCase();
    if (!trimmed) return;

    setPending(true);
    try {
      const response = await http.post<{
        ok: true;
        member: { name: string; nim: string | null };
        title: string;
        code: string;
        borrowedAt: string;
        dueDate: string;
        returnedAt: string;
        daysLate: number;
        fine: number;
        outcome: "late" | "reserved" | "available";
        reservedFor: string | null;
      }>("/loans/return", { code: trimmed });

      const data = response.data;
      const next: ReturnState = {
        result: {
          memberName: data.member.name,
          memberNim: data.member.nim,
          title: data.title,
          code: data.code,
          dueDate: data.dueDate,
          returnedAt: data.returnedAt,
          daysLate: data.daysLate,
          fine: data.fine,
          outcome: data.outcome,
          reservedFor: data.reservedFor,
        },
      };
      setState(next);

      const entry: SessionEntry = {
        key: `${next.result!.code}-${next.result!.returnedAt}`,
        title: next.result!.title,
        memberName: next.result!.memberName,
        fine: next.result!.fine,
      };
      setSession((prev) =>
        prev.some((item) => item.key === entry.key) ? prev : [entry, ...prev],
      );
    } catch (error) {
      const apiError = toApiError(error);
      setState({
        error:
          apiError.code === "NETWORK" || apiError.code === "TIMEOUT"
            ? "Status tidak pasti. Periksa daftar pinjaman sebelum mengulang."
            : apiError.message,
      });
    } finally {
      setPending(false);
    }
  }, []);

  const { videoRef, canvasRef, status: camera } = useQrScanner((scanned) => {
    setCode(scanned.trim().toUpperCase());
    void submit(scanned);
  }, !pending && !showResult);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl tracking-tight text-ink">
          Pengembalian buku
        </h1>
        <p className="mt-1 text-sm text-muted">
          Pindai QR buku untuk mengonfirmasi pengembalian. Denda dihitung otomatis.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="overflow-hidden rounded-card border border-line bg-ink">
          <div className="relative aspect-[4/3] w-full">
            <video
              ref={videoRef}
              muted
              playsInline
              className={cn(
                "size-full object-cover",
                camera === "active" ? "opacity-100" : "opacity-0",
              )}
            />
            <canvas ref={canvasRef} className="hidden" />

            {camera === "active" ? (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="size-2/3 rounded-field border-2 border-white/80" />
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center">
                {camera === "starting" ? (
                  <p className="text-sm text-white/85">Meminta izin kamera...</p>
                ) : null}
                {camera === "denied" ? (
                  <>
                    <Icon name="alert" className="size-6 text-white/70" />
                    <p className="font-medium text-white">Kamera tidak aktif</p>
                    <p className="text-xs text-white/70">
                      Ketik kode eksemplar secara manual di bawah.
                    </p>
                  </>
                ) : null}
                {camera === "insecure" ? (
                  <>
                    <Icon name="alert" className="size-6 text-white/70" />
                    <p className="font-medium text-white">Buka lewat HTTPS</p>
                    <p className="text-xs text-white/70">
                      Kamera butuh HTTPS atau localhost.
                    </p>
                  </>
                ) : null}
              </div>
            )}
          </div>
        </div>

        <div>
          <form
            className="flex items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void submit(code);
            }}
          >
            <div className="flex-1">
              <label htmlFor="return-code" className="text-sm font-medium text-ink">
                Kode eksemplar
              </label>
              <Input
                ref={inputRef}
                id="return-code"
                name="code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="BK-000123"
                className="mt-1.5 font-mono uppercase"
                autoComplete="off"
              />
            </div>
            <Button type="submit" disabled={pending || !code}>
              {pending ? "Memproses..." : "Proses"}
            </Button>
          </form>

          {state.error ? (
            <Alert tone="danger" className="mt-3">
              {state.error}
            </Alert>
          ) : null}

          {showResult && result ? (
            <div className="mt-4 rounded-card border border-line bg-paper p-4">
              <p className="text-xs font-medium text-muted">
                Hasil terbaru
              </p>
              <p className="mt-1 text-base font-semibold text-ink">{result.title}</p>
              <p className="text-sm text-ink-soft">
                {result.memberName}
                {result.memberNim ? ` (${result.memberNim})` : ""}
              </p>
              <p className="mt-1 font-mono text-xs text-muted">{result.code}</p>

              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-muted">Jatuh tempo</dt>
                  <dd className="text-ink">{formatDate(result.dueDate)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Tanggal kembali</dt>
                  <dd className="text-ink">{formatDate(result.returnedAt)}</dd>
                </div>
              </dl>

              <div className="mt-3">
                {result.outcome === "late" ? (
                  <div className="rounded-field border border-danger/25 bg-danger-soft px-3 py-2.5">
                    <p className="text-sm font-semibold text-danger">
                      Terlambat {result.daysLate} hari
                    </p>
                    <p className="mt-0.5 text-xl font-semibold text-danger">
                      {formatRupiah(result.fine)}
                    </p>
                    <p className="mt-1 text-xs text-danger">
                      Minta anggota membayar ke petugas (menu Denda)
                    </p>
                  </div>
                ) : result.outcome === "reserved" ? (
                  <div className="rounded-field border border-info/25 bg-info-soft px-3 py-2.5">
                    <p className="text-sm font-semibold text-info">
                      Taruh di rak reservasi, untuk{" "}
                      {result.reservedFor ?? "anggota berikutnya"}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-field border border-success/25 bg-success-soft px-3 py-2.5">
                    <p className="text-sm font-semibold text-success">Kembali ke rak</p>
                  </div>
                )}
              </div>

              <Button
                variant="secondary"
                className="mt-3 w-full"
                onClick={() => {
                  setAcknowledged(key);
                  setCode("");
                  inputRef.current?.focus();
                }}
              >
                Kembalikan buku berikutnya
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      <div>
        <h2 className="text-sm font-semibold text-ink">
          Dikembalikan pada sesi ini
        </h2>
        {session.length === 0 ? (
          <p className="mt-1 text-sm text-muted">
            Belum ada buku yang diproses pada sesi ini.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-line rounded-card border border-line bg-paper">
            {session.map((entry) => (
              <li
                key={entry.key}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm"
              >
                <span className="text-ink">{entry.title}</span>
                <span className="text-xs text-muted">
                  {entry.memberName} ·{" "}
                  {entry.fine > 0 ? formatRupiah(entry.fine) : "tanpa denda"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

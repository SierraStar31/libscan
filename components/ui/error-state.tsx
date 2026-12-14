"use client";

import { Button } from "@/components/ui/button";

export function ErrorState({
  title = "Halaman gagal dimuat",
  description = "Permintaan ke server gagal diproses. Periksa koneksi lalu coba lagi.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-card border border-danger/25 bg-danger-soft px-5 py-8">
      <h2 className="text-base font-semibold text-danger">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-ink-soft">{description}</p>
      {onRetry ? (
        <Button variant="secondary" className="mt-4" onClick={onRetry}>
          Coba lagi
        </Button>
      ) : null}
    </div>
  );
}

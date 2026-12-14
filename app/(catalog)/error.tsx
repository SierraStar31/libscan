"use client";

import { ErrorState } from "@/components/ui/error-state";

export default function CatalogError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  void error;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
      <ErrorState
        title="Katalog gagal dimuat"
        description="Data buku tidak bisa diambil dari server. Periksa koneksi lalu coba lagi."
        onRetry={retry}
      />
    </div>
  );
}

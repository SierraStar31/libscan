"use client";

import { ErrorState } from "@/components/ui/error-state";

export default function MemberAreaError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  void error;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <ErrorState
        title="Data gagal dimuat"
        description="Pinjaman atau reservasi tidak bisa diambil dari server. Periksa koneksi lalu coba lagi."
        onRetry={retry}
      />
    </div>
  );
}

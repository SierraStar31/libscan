"use client";

import { ErrorState } from "@/components/ui/error-state";

export default function AdminAreaError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  void error;

  return (
    <ErrorState
      title="Data gagal dimuat"
      description="Permintaan ke database gagal diproses. Periksa koneksi lalu coba lagi."
      onRetry={retry}
    />
  );
}

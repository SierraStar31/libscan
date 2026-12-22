"use client";

import { ErrorState } from "@/components/ui/error-state";

export default function AuthError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  void error;

  return (
    <div className="rounded-card border border-line bg-paper p-6 sm:p-7">
      <ErrorState
        title="Halaman gagal dimuat"
        description="Permintaan ke server gagal diproses. Coba lagi, atau kembali ke halaman masuk."
        onRetry={retry}
      />
      <a
        href="/login"
        className="mt-4 inline-block text-sm font-medium text-brand-700 underline-offset-4 hover:underline"
      >
        Kembali ke halaman masuk
      </a>
    </div>
  );
}

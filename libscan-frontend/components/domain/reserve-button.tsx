"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { http, toApiError } from "@/lib/http";
import { Button, buttonStyles } from "@/components/ui/button";

export function ReserveButton({
  bookId,
  canReserve,
  reason,
  loggedIn,
}: {
  bookId: string;
  canReserve: boolean;
  reason?: string | null;
  loggedIn: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loggedIn) {
    return (
      <div className="space-y-2">
        <Link href={`/login?next=/books/${bookId}`} className={buttonStyles("primary", "md")}>
          Masuk untuk reservasi
        </Link>
        <p className="text-xs text-muted">
          Reservasi butuh akun aktif.
        </p>
      </div>
    );
  }

  async function reserve() {
    setPending(true);
    setError(null);
    try {
      await http.post("/reservations", { bookId });
      router.push("/my-reservations?created=1");
      router.refresh();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button type="button" onClick={() => void reserve()} disabled={!canReserve || pending}>
        {pending ? "Memproses..." : "Reservasi"}
      </Button>
      {!canReserve && reason ? (
        <p className="text-xs text-muted">{reason}</p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

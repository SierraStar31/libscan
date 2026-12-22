"use client";

import Link from "next/link";
import { useActionState } from "react";
import { reserveBookAction, type ReservationState } from "@/lib/actions/reservations";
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
  const [state, formAction, pending] = useActionState<ReservationState, FormData>(
    reserveBookAction,
    {},
  );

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

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="bookId" value={bookId} />
      <Button type="submit" disabled={!canReserve || pending}>
        {pending ? "Memproses..." : "Reservasi"}
      </Button>
      {!canReserve && reason ? (
        <p className="text-xs text-muted">{reason}</p>
      ) : null}
      {state.error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

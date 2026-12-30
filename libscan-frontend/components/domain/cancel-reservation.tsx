"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { http, toApiError } from "@/lib/http";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

export function CancelReservationButton({
  reservationId,
  title,
  status,
}: {
  reservationId: string;
  title: string;
  status: "WAITING" | "READY";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setPending(true);
    setError(null);
    try {
      await http.delete(`/reservations/${reservationId}`);
      setOpen(false);
      router.push("/my-reservations?cancelled=1");
      router.refresh();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        Batalkan
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Batalkan reservasi"
        description={`Batalkan reservasi untuk ${title}?`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Tidak
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={() => void cancel()}
              disabled={pending}
            >
              {pending ? "Memproses..." : "Ya, batalkan"}
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          <p className="text-sm text-muted">
            {status === "READY"
              ? "Eksemplar yang sedang ditahan akan diteruskan ke anggota berikutnya di antrean."
              : "Posisi antreanmu akan hilang dan tidak bisa dikembalikan."}
          </p>
          {error ? <Alert tone="danger">{error}</Alert> : null}
        </div>
      </Dialog>
    </>
  );
}

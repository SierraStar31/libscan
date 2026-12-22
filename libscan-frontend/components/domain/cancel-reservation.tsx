"use client";

import { useState } from "react";
import { cancelReservationAction } from "@/lib/actions/reservations";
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
  const [open, setOpen] = useState(false);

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
            <form action={cancelReservationAction}>
              <input type="hidden" name="reservationId" value={reservationId} />
              <Button type="submit" variant="danger">
                Ya, batalkan
              </Button>
            </form>
          </>
        }
      >
        <p className="text-sm text-muted">
          {status === "READY"
            ? "Eksemplar yang sedang ditahan akan diteruskan ke anggota berikutnya di antrean."
            : "Posisi antreanmu akan hilang dan tidak bisa dikembalikan."}
        </p>
      </Dialog>
    </>
  );
}

"use client";

import { useActionState, useState } from "react";
import { payFineAction, type PayFineState } from "@/lib/actions/admin";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { formatRupiah } from "@/lib/format";

export function PayFineButton({
  fineId,
  memberName,
  memberNim,
  title,
  type,
  amount,
}: {
  fineId: string;
  memberName: string;
  memberNim: string | null;
  title: string;
  type: "LATE" | "LOST";
  amount: number;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<PayFineState, FormData>(
    payFineAction,
    {},
  );

  const typeLabel = type === "LATE" ? "keterlambatan" : "buku hilang";

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        Tandai Lunas
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Terima pembayaran denda"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <form action={formAction}>
              <input type="hidden" name="fineId" value={fineId} />
              <Button type="submit" disabled={pending || Boolean(state.success)}>
                {pending ? "Memproses..." : "Terima"}
              </Button>
            </form>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-ink">
            Terima {formatRupiah(amount)} tunai dari {memberName}
            {memberNim ? ` (${memberNim})` : ""} untuk denda {typeLabel} {title}?
          </p>

          <div>
            <label htmlFor={`note-${fineId}`} className="text-sm font-medium text-ink">
              Catatan (opsional)
            </label>
            <Textarea
              id={`note-${fineId}`}
              name="note"
              rows={2}
              maxLength={200}
              className="mt-1.5"
            />
          </div>

          {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
          {state.success ? <Alert tone="success">{state.success}</Alert> : null}
        </div>
      </Dialog>
    </>
  );
}

"use client";

import { useActionState, useState } from "react";
import { markLostAction, type MarkLostState } from "@/lib/actions/admin";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { formatRupiah } from "@/lib/format";

export function MarkLostButton({
  loanId,
  title,
  memberName,
  price,
  size = "sm",
}: {
  loanId: string;
  title: string;
  memberName: string;
  price: number;
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [state, formAction, pending] = useActionState<MarkLostState, FormData>(
    markLostAction,
    {},
  );

  if (state.success) {
    return (
      <span className="text-xs font-medium text-danger">{state.success}</span>
    );
  }

  return (
    <>
      <Button variant="danger" size={size} onClick={() => setOpen(true)}>
        Tandai Hilang
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Tandai buku hilang"
        description="Tindakan ini mengubah status pinjaman dan eksemplar menjadi hilang."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <form action={formAction}>
              <input type="hidden" name="loanId" value={loanId} />
              <Button type="submit" variant="danger" disabled={!confirmed || pending}>
                {pending ? "Memproses..." : "Konfirmasi"}
              </Button>
            </form>
          </>
        }
      >
        <div className="space-y-3">
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <dt className="text-xs text-muted">Anggota</dt>
              <dd className="text-ink">{memberName}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Judul</dt>
              <dd className="text-ink">{title}</dd>
            </div>
          </dl>

          <p className="rounded-field border border-danger/25 bg-danger-soft px-3 py-2 text-xs font-medium text-danger">
            Denda yang akan dibuat: {formatRupiah(price)} (harga buku).
            Tindakan ini tidak dapat dibatalkan.
          </p>

          <div>
            <label htmlFor="lost-note" className="text-sm font-medium text-ink">
              Catatan (opsional)
            </label>
            <Textarea
              id="lost-note"
              name="note"
              rows={2}
              maxLength={200}
              placeholder="Contoh: dilaporkan hilang di angkutan umum"
              className="mt-1.5"
            />
          </div>

          <Checkbox
            id="lost-confirm"
            name="confirm"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            label="Saya sudah memastikan pinjaman ini benar"
          />

          {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
        </div>
      </Dialog>
    </>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { http, toApiError } from "@/lib/http";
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
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function submit() {
    if (!confirmed) {
      setError("Centang pernyataan konfirmasi dulu");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await http.post<{ ok: true; amount: number }>(
        `/loans/${loanId}/mark-lost`,
        { note },
      );
      setSuccess(
        `Buku ditandai hilang. Denda Rp${response.data.amount.toLocaleString("id-ID")} telah dibuat`,
      );
      router.refresh();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setPending(false);
    }
  }

  if (success) {
    return <span className="text-xs font-medium text-danger">{success}</span>;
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
            <Button
              type="button"
              variant="danger"
              onClick={() => void submit()}
              disabled={!confirmed || pending}
            >
              {pending ? "Memproses..." : "Konfirmasi"}
            </Button>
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
              rows={2}
              maxLength={200}
              placeholder="Contoh: dilaporkan hilang di angkutan umum"
              className="mt-1.5"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>

          <Checkbox
            id="lost-confirm"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            label="Saya sudah memastikan pinjaman ini benar"
          />

          {error ? <Alert tone="danger">{error}</Alert> : null}
        </div>
      </Dialog>
    </>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { http, toApiError } from "@/lib/http";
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
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const typeLabel = type === "LATE" ? "keterlambatan" : "buku hilang";

  async function submit() {
    setPending(true);
    setError(null);
    try {
      const response = await http.post<{ ok: true; canBorrow: boolean; remaining: string }>(
        `/fines/${fineId}/pay`,
        { note },
      );
      setSuccess(
        response.data.canBorrow
          ? "Lunas. Anggota ini sekarang dapat meminjam"
          : `Masih ada kewajiban lain: ${response.data.remaining}`,
      );
      router.refresh();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setPending(false);
    }
  }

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
            <Button
              type="button"
              onClick={() => void submit()}
              disabled={pending || Boolean(success)}
            >
              {pending ? "Memproses..." : "Terima"}
            </Button>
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
              rows={2}
              maxLength={200}
              className="mt-1.5"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>

          {error ? <Alert tone="danger">{error}</Alert> : null}
          {success ? <Alert tone="success">{success}</Alert> : null}
        </div>
      </Dialog>
    </>
  );
}

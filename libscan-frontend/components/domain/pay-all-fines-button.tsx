"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { http, toApiError } from "@/lib/http";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { formatRupiah } from "@/lib/format";

export function PayAllFinesButton({
  userId,
  memberName,
  total,
}: {
  userId: string;
  memberName: string;
  total: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function payAll() {
    setPending(true);
    setError(null);
    try {
      const response = await http.post<{ ok: true; count: number }>(
        `/fines/user/${userId}/pay-all`,
        {},
      );
      router.push(`/admin/fines?paid=${response.data.count}`);
      router.refresh();
    } catch (err) {
      const apiError = toApiError(err);
      setError(apiError.message);
      router.push(`/admin/fines?error=${encodeURIComponent(apiError.code)}`);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        size="sm"
        onClick={() => setOpen(true)}
        disabled={pending}
        aria-label={`Lunasi semua denda ${memberName}`}
      >
        {pending ? "Memproses..." : "Lunasi semua"}
      </Button>
      {error ? <p className="text-xs text-danger">{error}</p> : null}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Lunasi semua denda"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button onClick={() => void payAll()} disabled={pending}>
              {pending ? "Memproses..." : "Lunasi semua"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink">
          Terima pembayaran seluruh denda belum lunas {memberName} sebesar{" "}
          {formatRupiah(total)}?
        </p>
        {error ? (
          <Alert tone="danger" className="mt-3">
            {error}
          </Alert>
        ) : null}
      </Dialog>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { addCopiesAction, type CopiesState } from "@/lib/actions/books";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export function AddCopiesButton({ bookId }: { bookId: string }) {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState("1");
  const [state, formAction, pending] = useActionState<CopiesState, FormData>(
    addCopiesAction,
    {},
  );

  return (
    <>
      <Button onClick={() => setOpen(true)}>Tambah Eksemplar</Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Tambah eksemplar"
        description="Kode eksemplar dibuat otomatis dengan format BK-NNNNNN."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Tutup
            </Button>
            <form action={formAction}>
              <input type="hidden" name="bookId" value={bookId} />
              <Button type="submit" disabled={pending}>
                {pending ? "Menambahkan..." : "Tambah"}
              </Button>
            </form>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label htmlFor="copy-count" className="text-sm font-medium text-ink">
              Jumlah eksemplar
            </label>
            <Input
              id="copy-count"
              name="count"
              type="number"
              min={1}
              max={50}
              value={count}
              onChange={(event) => setCount(event.target.value)}
              className="mt-1.5"
            />
            <p className="mt-1 text-xs text-muted">Antara 1 sampai 50.</p>
          </div>

          {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
          {state.success ? (
            <Alert tone="success">
              {state.success}.{" "}
              <Link
                href={`/admin/qr-print?mode=unprinted&bookId=${bookId}`}
                className="font-medium underline"
              >
                Cetak QR eksemplar baru
              </Link>
            </Alert>
          ) : null}
        </div>
      </Dialog>
    </>
  );
}

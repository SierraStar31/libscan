"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { addCopiesSchema, type AddCopiesValues } from "@/lib/schemas/book";
import { http, toApiError } from "@/lib/http";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export function AddCopiesButton({ bookId }: { bookId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddCopiesValues>({
    resolver: zodResolver(addCopiesSchema),
    defaultValues: { count: "1" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setSuccess(null);
    try {
      const response = await http.post<{ created: number }>(
        `/admin/books/${bookId}/copies`,
        { count: Number(values.count) },
      );
      setSuccess(`${response.data.created} eksemplar ditambahkan`);
      reset({ count: "1" });
      router.refresh();
    } catch (error) {
      setFormError(toApiError(error).message);
    }
  });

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
            <Button
              type="submit"
              form="add-copies-form"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Menambahkan..." : "Tambah"}
            </Button>
          </>
        }
      >
        <form id="add-copies-form" onSubmit={onSubmit} className="space-y-3" noValidate>
          <div>
            <label htmlFor="copy-count" className="text-sm font-medium text-ink">
              Jumlah eksemplar
            </label>
            <Input
              id="copy-count"
              type="number"
              min={1}
              max={50}
              aria-invalid={errors.count ? true : undefined}
              className="mt-1.5"
              {...register("count")}
            />
            {errors.count ? (
              <p className="mt-1 text-xs font-medium text-danger">
                {errors.count.message}
              </p>
            ) : (
              <p className="mt-1 text-xs text-muted">Antara 1 sampai 50.</p>
            )}
          </div>

          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          {success ? (
            <Alert tone="success">
              {success}.{" "}
              <Link
                href={`/admin/qr-print?mode=unprinted&bookId=${bookId}`}
                className="font-medium underline"
              >
                Cetak QR eksemplar baru
              </Link>
            </Alert>
          ) : null}
        </form>
      </Dialog>
    </>
  );
}

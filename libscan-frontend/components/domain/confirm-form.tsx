"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { http, toApiError } from "@/lib/http";
import { Alert } from "@/components/ui/alert";
import { Button, type ButtonVariant } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

type HttpMethod = "post" | "patch" | "delete";

export function ConfirmForm({
  method,
  path,
  body,
  triggerLabel,
  title,
  description,
  confirmLabel = "Konfirmasi",
  variant = "danger",
  size = "sm",
  successMessage,
  redirectTo,
}: {
  method: HttpMethod;
  path: string;
  body?: Record<string, string>;
  triggerLabel: string;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: ButtonVariant;
  size?: "sm" | "md";
  successMessage?: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setPending(true);
    setError(null);
    try {
      await http.request({ method, url: path, data: body });
      setOpen(false);
      if (redirectTo) {
        router.push(redirectTo);
      }
      router.refresh();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button variant={variant} size={size} onClick={() => setOpen(true)}>
        {triggerLabel}
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        description={description}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button
              type="button"
              variant={variant}
              disabled={pending}
              onClick={() => void submit()}
            >
              {pending ? "Memproses..." : confirmLabel}
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          <p className="text-sm text-muted">
            Pastikan data sudah benar. Tindakan ini langsung diterapkan.
          </p>
          {error ? <Alert tone="danger">{error}</Alert> : null}
          {successMessage ? (
            <p className="text-sm text-success">{successMessage}</p>
          ) : null}
        </div>
      </Dialog>
    </>
  );
}

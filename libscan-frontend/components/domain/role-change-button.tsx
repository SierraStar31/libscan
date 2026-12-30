"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { http, toApiError } from "@/lib/http";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { roleLabels } from "@/lib/auth/roles";

export function RoleChangeButton({
  userId,
  name,
  role,
  disabledReason,
}: {
  userId: string;
  name: string;
  role: string;
  disabledReason?: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(role);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function submit() {
    setPending(true);
    setError(null);
    setSuccess(null);
    try {
      await http.patch(`/admin/users/${userId}/role`, { role: selected });
      setSuccess("Peran diperbarui");
      router.refresh();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setPending(false);
    }
  }

  if (disabledReason) {
    return (
      <span className="text-xs text-muted" title={disabledReason}>
        Ubah Peran
      </span>
    );
  }

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        Ubah Peran
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Ubah peran"
        description={`Ubah peran ${name}?`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="button" onClick={() => void submit()} disabled={pending}>
              {pending ? "Menyimpan..." : "Simpan"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label htmlFor={`role-${userId}`} className="text-sm font-medium text-ink">
              Peran
            </label>
            <Select
              id={`role-${userId}`}
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
              className="mt-1.5"
            >
              {Object.entries(roleLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          {error ? <Alert tone="danger">{error}</Alert> : null}
          {success ? <Alert tone="success">{success}</Alert> : null}
        </div>
      </Dialog>
    </>
  );
}

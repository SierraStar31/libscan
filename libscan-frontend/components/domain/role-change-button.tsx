"use client";

import { useActionState, useState } from "react";
import { changeRoleAction, type UserFormState } from "@/lib/actions/users";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";

const roleLabels: Record<string, string> = {
  MEMBER: "Anggota",
  STAFF: "Petugas",
  ADMIN: "Admin",
};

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
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(role);
  const [state, formAction, pending] = useActionState<UserFormState, FormData>(
    changeRoleAction,
    {},
  );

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
            <Button type="submit" form={`role-form-${userId}`} disabled={pending}>
              {pending ? "Menyimpan..." : "Simpan"}
            </Button>
          </>
        }
      >
        <form id={`role-form-${userId}`} action={formAction} className="space-y-3">
          <input type="hidden" name="userId" value={userId} />
          <div>
            <label htmlFor={`role-${userId}`} className="text-sm font-medium text-ink">
              Peran
            </label>
            <Select
              id={`role-${userId}`}
              name="role"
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
          {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
          {state.success ? <Alert tone="success">{state.success}</Alert> : null}
        </form>
      </Dialog>
    </>
  );
}

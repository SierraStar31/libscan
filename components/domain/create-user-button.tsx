"use client";

import { useActionState, useState } from "react";
import { createStaffAction, type UserFormState } from "@/lib/actions/users";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Select } from "@/components/ui/select";

export function CreateUserButton() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<UserFormState, FormData>(
    createStaffAction,
    {},
  );

  return (
    <>
      <Button onClick={() => setOpen(true)}>Tambah Petugas</Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Tambah petugas"
        description="Akun petugas dan admin hanya dibuat di sini, bukan lewat pendaftaran umum."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Tutup
            </Button>
            <Button type="submit" form="create-user-form" disabled={pending}>
              {pending ? "Menyimpan..." : "Simpan akun"}
            </Button>
          </>
        }
      >
        <form id="create-user-form" action={formAction} className="space-y-3">
          <Field id="staff-name" label="Nama" error={state.fieldErrors?.name}>
            <Input id="staff-name" name="name" required />
          </Field>
          <Field id="staff-email" label="Email" error={state.fieldErrors?.email}>
            <Input id="staff-email" name="email" type="email" required />
          </Field>
          <Field
            id="staff-password"
            label="Password awal"
            hint="8 sampai 64 karakter, memuat huruf dan angka"
            error={state.fieldErrors?.password}
          >
            <PasswordInput
              id="staff-password"
              name="password"
              autoComplete="new-password"
              required
            />
          </Field>
          <Field id="staff-role" label="Peran" error={state.fieldErrors?.role}>
            <Select id="staff-role" name="role" defaultValue="STAFF">
              <option value="STAFF">Petugas</option>
              <option value="ADMIN">Admin</option>
            </Select>
          </Field>

          {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
          {state.success ? <Alert tone="success">{state.success}</Alert> : null}
        </form>
      </Dialog>
    </>
  );
}

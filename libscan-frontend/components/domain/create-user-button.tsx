"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { createStaffSchema, type CreateStaffValues } from "@/lib/schemas/user";
import { http, toApiError } from "@/lib/http";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { describedBy, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Select } from "@/components/ui/select";

export function CreateUserButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateStaffValues>({
    resolver: zodResolver(createStaffSchema),
    defaultValues: { name: "", email: "", password: "", role: "STAFF" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setSuccess(null);
    try {
      const response = await http.post<{ success: string }>("/admin/users", values);
      setSuccess(response.data.success);
      reset();
      router.refresh();
    } catch (err) {
      const apiError = toApiError(err);
      if (apiError.errors) {
        for (const [field, message] of Object.entries(apiError.errors)) {
          if (field === "name" || field === "email" || field === "password" || field === "role") {
            setError(field, { message });
          }
        }
      }
      setFormError(apiError.message);
    }
  });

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
            <Button type="submit" form="create-user-form" disabled={isSubmitting}>
              {isSubmitting ? "Menyimpan..." : "Simpan akun"}
            </Button>
          </>
        }
      >
        <form id="create-user-form" onSubmit={onSubmit} className="space-y-3" noValidate>
          <Field id="staff-name" label="Nama" error={errors.name?.message}>
            <Input
              id="staff-name"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={describedBy("staff-name", undefined, errors.name?.message)}
              {...register("name")}
            />
          </Field>
          <Field id="staff-email" label="Email" error={errors.email?.message}>
            <Input
              id="staff-email"
              type="email"
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={describedBy("staff-email", undefined, errors.email?.message)}
              {...register("email")}
            />
          </Field>
          <Field
            id="staff-password"
            label="Password awal"
            hint="8 sampai 64 karakter, memuat huruf dan angka"
            error={errors.password?.message}
          >
            <PasswordInput
              id="staff-password"
              autoComplete="new-password"
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={describedBy(
                "staff-password",
                "8 sampai 64 karakter, memuat huruf dan angka",
                errors.password?.message,
              )}
              {...register("password")}
            />
          </Field>
          <Field id="staff-role" label="Peran" error={errors.role?.message}>
            <Select id="staff-role" {...register("role")}>
              <option value="STAFF">Petugas</option>
              <option value="ADMIN">Admin</option>
            </Select>
          </Field>

          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          {success ? <Alert tone="success">{success}</Alert> : null}
        </form>
      </Dialog>
    </>
  );
}

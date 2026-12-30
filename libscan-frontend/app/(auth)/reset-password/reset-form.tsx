"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { resetPasswordSchema, type ResetPasswordValues } from "@/lib/schemas/auth";
import { http, toApiError } from "@/lib/http";
import { Button } from "@/components/ui/button";
import { describedBy, Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { PasswordInput } from "@/components/ui/password-input";
import { cn } from "@/lib/cn";

const rules = [
  { label: "Minimal 8 karakter", test: (value: string) => value.length >= 8 },
  { label: "Maksimal 64 karakter", test: (value: string) => value.length <= 64 },
  { label: "Memuat huruf", test: (value: string) => /[A-Za-z]/.test(value) },
  { label: "Memuat angka", test: (value: string) => /\d/.test(value) },
];

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, password: "", confirmation: "" },
  });

  const password = watch("password") ?? "";

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await http.post("/auth/reset-password", values);
      router.push("/login?reset=1");
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.errors) {
        for (const [field, message] of Object.entries(apiError.errors)) {
          if (field === "password" || field === "confirmation") {
            setError(field, { message });
          }
        }
      }
      setFormError(apiError.message);
    }
  });

  return (
    <div className="rounded-card border border-line bg-paper p-6 sm:p-7">
      <h1 className="text-xl font-semibold text-ink">Atur password baru</h1>
      <p className="mt-1 text-sm text-muted">
        Pilih password yang belum pernah kamu pakai sebelumnya.
      </p>

      {formError ? (
        <p role="alert" className="mt-4 rounded-field border border-danger/25 bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
          {formError}
        </p>
      ) : null}

      <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
        <input type="hidden" {...register("token")} />

        <Field id="password" label="Password baru" error={errors.password?.message}>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={describedBy("password", undefined, errors.password?.message)}
            {...register("password")}
          />
        </Field>

        <ul className="grid gap-1.5 text-xs">
          {rules.map((rule) => {
            const met = rule.test(password);
            return (
              <li
                key={rule.label}
                className={cn(
                  "flex items-center gap-2",
                  met ? "text-success" : "text-muted",
                )}
              >
                <Icon name="check" className="size-3.5" />
                <span>{rule.label}</span>
              </li>
            );
          })}
        </ul>

        <Field
          id="confirmation"
          label="Konfirmasi password"
          error={errors.confirmation?.message}
        >
          <PasswordInput
            id="confirmation"
            autoComplete="new-password"
            aria-invalid={errors.confirmation ? true : undefined}
            aria-describedby={describedBy(
              "confirmation",
              undefined,
              errors.confirmation?.message,
            )}
            {...register("confirmation")}
          />
        </Field>

        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Menyimpan..." : "Simpan password"}
        </Button>
      </form>
    </div>
  );
}

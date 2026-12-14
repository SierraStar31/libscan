"use client";

import { useActionState, useState } from "react";
import { resetPasswordAction, type AuthState } from "@/lib/actions/auth";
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
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    resetPasswordAction,
    {},
  );
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");

  return (
    <div className="rounded-card border border-line bg-paper p-6 sm:p-7">
      <h1 className="text-xl font-semibold text-ink">Atur password baru</h1>
      <p className="mt-1 text-sm text-muted">
        Pilih password yang belum pernah kamu pakai sebelumnya.
      </p>

      {state.error ? (
        <p role="alert" className="mt-4 rounded-field border border-danger/25 bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
          {state.error}
        </p>
      ) : null}

      <form action={formAction} className="mt-5 space-y-4">
        <input type="hidden" name="token" value={token} />

        <Field id="password" label="Password baru" error={state.fieldErrors?.password}>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={state.fieldErrors?.password ? true : undefined}
            aria-describedby={describedBy(
              "password",
              undefined,
              state.fieldErrors?.password,
            )}
            required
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
          error={state.fieldErrors?.confirmation}
        >
          <PasswordInput
            id="confirmation"
            name="confirmation"
            autoComplete="new-password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            aria-invalid={state.fieldErrors?.confirmation ? true : undefined}
            aria-describedby={describedBy(
              "confirmation",
              undefined,
              state.fieldErrors?.confirmation,
            )}
            required
          />
        </Field>

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan password"}
        </Button>
      </form>
    </div>
  );
}

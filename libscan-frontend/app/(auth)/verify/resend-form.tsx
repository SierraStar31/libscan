"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { resendVerificationSchema } from "@/lib/schemas/auth";
import { http, toApiError } from "@/lib/http";
import { Button } from "@/components/ui/button";
import { describedBy, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type ResendValues = { identifier: string };

type ResendResult = {
  notice?: string;
  emailSent?: boolean;
  demoLink?: string;
};

export function ResendVerificationForm() {
  const [result, setResult] = useState<ResendResult | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResendValues>({
    resolver: zodResolver(resendVerificationSchema),
    defaultValues: { identifier: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const response = await http.post<ResendResult>(
        "/auth/resend-verification",
        values,
      );
      setResult(response.data);
    } catch (error) {
      setFormError(toApiError(error).message);
    }
  });

  return (
    <form onSubmit={onSubmit} className="mt-5 space-y-3" noValidate>
      <Field id="resend-email" label="Email kampus" error={errors.identifier?.message}>
        <Input
          id="resend-email"
          type="email"
          placeholder="2412005@students.universitasmulia.ac.id"
          aria-invalid={errors.identifier ? true : undefined}
          aria-describedby={describedBy("resend-email", undefined, errors.identifier?.message)}
          {...register("identifier")}
        />
      </Field>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Mengirim..." : "Kirim ulang link verifikasi"}
      </Button>

      {result?.notice ? (
        <p className="text-sm text-ink-soft">{result.notice}</p>
      ) : null}
      {formError ? (
        <p className="text-sm font-medium text-danger">{formError}</p>
      ) : null}
      {result?.emailSent === false && !result.demoLink ? (
        <p className="text-sm font-medium text-warning">
          Email belum terkirim. Coba lagi beberapa saat lagi.
        </p>
      ) : null}
      {result?.demoLink ? (
        <p className="text-sm text-ink-soft">
          Mode demo,{" "}
          <Link href={result.demoLink} className="font-medium text-brand-700 underline">
            buka tautan verifikasi
          </Link>
        </p>
      ) : null}
    </form>
  );
}

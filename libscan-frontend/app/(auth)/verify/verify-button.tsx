"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { http, toApiError } from "@/lib/http";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function VerifyEmailButton({ token }: { token: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function verify() {
    setPending(true);
    setError(null);
    try {
      await http.post("/auth/verify-email", { token });
      router.push("/login?verified=1");
      router.refresh();
    } catch (err) {
      const apiError = toApiError(err);
      setError(apiError.message);
      const stateByCode: Record<string, string> = {
        TOKEN_INVALID: "invalid",
        TOKEN_USED: "used",
        TOKEN_EXPIRED: "expired",
      };
      const state = stateByCode[apiError.code];
      if (state) router.push(`/verify?state=${state}`);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-5 space-y-3">
      <Button
        type="button"
        size="lg"
        className="w-full"
        disabled={pending}
        onClick={() => void verify()}
      >
        {pending ? "Memverifikasi..." : "Verifikasi akun sekarang"}
      </Button>
      {error ? <Alert tone="danger">{error}</Alert> : null}
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { http, toApiError } from "@/lib/http";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function MarkQrPrintedButton({ codes }: { codes: string[] }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function markPrinted() {
    setPending(true);
    setError(null);
    try {
      const response = await http.post<{ printed: number }>(
        "/admin/copies/mark-printed",
        { codes },
      );
      router.push(`/admin/qr-print?printed=${response.data.printed}`);
      router.refresh();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        variant="secondary"
        onClick={() => void markPrinted()}
        disabled={codes.length === 0 || pending}
      >
        {pending ? "Memproses..." : "Tandai sudah dicetak"}
      </Button>
      {error ? <Alert tone="danger">{error}</Alert> : null}
    </div>
  );
}

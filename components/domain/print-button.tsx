"use client";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";

export function PrintButton() {
  return (
    <Button onClick={() => window.print()} size="md">
      <Icon name="printer" className="size-4" />
      Cetak
    </Button>
  );
}

"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit() {
  for (const listener of listeners) listener();
}

function key(id: string) {
  return `libscan:banner:${id}`;
}

export function DismissibleBanner({
  id,
  message,
  href,
  linkLabel,
  tone = "warning",
}: {
  id: string;
  message: string;
  href: string;
  linkLabel: string;
  tone?: "warning" | "info";
}) {
  const storageKey = key(id);

  const dismissed = useSyncExternalStore(
    subscribe,
    () => window.sessionStorage.getItem(storageKey) === "1",
    () => false,
  );

  if (dismissed) return null;

  return (
    <div
      className={cn(
        "flex items-start gap-3 border-b px-4 py-2.5 text-sm sm:px-6",
        tone === "warning"
          ? "border-warning/25 bg-warning-soft text-warning"
          : "border-info/25 bg-info-soft text-info",
      )}
    >
      <Icon
        name={tone === "warning" ? "alert" : "info"}
        className="mt-0.5 size-4 shrink-0"
      />
      <p className="flex-1">
        {message}{" "}
        <Link href={href} className="font-medium underline underline-offset-2">
          {linkLabel}
        </Link>
      </p>
      <Button
        variant="ghost"
        size="sm"
        aria-label="Tutup pengingat"
        onClick={() => {
          window.sessionStorage.setItem(storageKey, "1");
          emit();
        }}
        className="size-11 shrink-0 px-0"
      >
        <Icon name="close" className="size-4" />
      </Button>
    </div>
  );
}

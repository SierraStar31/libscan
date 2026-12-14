import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type StatTone = "default" | "warning" | "danger" | "brand";

const tones: Record<StatTone, string> = {
  default: "border-line bg-paper",
  warning: "border-warning/30 bg-warning-soft",
  danger: "border-danger/30 bg-danger-soft",
  brand: "border-brand-700/20 bg-brand-50",
};

export function Stat({
  label,
  value,
  hint,
  href,
  tone = "default",
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  href?: string;
  tone?: StatTone;
  className?: string;
}) {
  const body = (
    <>
      <span className="text-xs font-medium uppercase tracking-wide text-muted">
        {label}
      </span>
      <span className="mt-1 block text-2xl font-semibold tabular-nums text-ink">
        {value}
      </span>
      {hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </>
  );

  const classes = cn(
    "flex flex-col rounded-card border px-4 py-3.5",
    tones[tone],
    href && "transition-colors hover:border-brand-700/40 hover:bg-brand-50",
    className,
  );

  if (href) {
    return (
      <Link href={href} className={classes}>
        {body}
      </Link>
    );
  }

  return <div className={classes}>{body}</div>;
}

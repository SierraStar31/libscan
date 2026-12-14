import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export const controlStyles =
  "w-full rounded-field border border-line bg-paper px-3 text-sm text-ink placeholder:text-muted/80 transition-colors focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/25 disabled:bg-surface disabled:text-muted aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger/20";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(controlStyles, "h-11", className)} {...props} />;
}

import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { controlStyles } from "./input";

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(controlStyles, "h-11 pr-8", className)} {...props}>
      {children}
    </select>
  );
}

import type { TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { controlStyles } from "./input";

export function Textarea({
  className,
  rows = 3,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      rows={rows}
      className={cn(controlStyles, "resize-y py-2.5", className)}
      {...props}
    />
  );
}

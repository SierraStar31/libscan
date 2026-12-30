import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "inverse"
  | "onDark";
export type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-brand-700 text-white hover:bg-brand-800 active:bg-brand-900",
  secondary:
    "border border-line bg-paper text-ink hover:bg-surface active:bg-brand-50",
  ghost: "text-ink-soft hover:bg-surface hover:text-ink",
  danger: "bg-danger text-white hover:bg-danger-hover active:bg-danger-active",
  // Dipakai di atas bidang maroon.
  inverse: "bg-white text-brand-800 hover:bg-brand-50 active:bg-brand-100",
  onDark: "border border-white/30 text-white hover:bg-white/10 active:bg-white/15",
};

// Semua ukuran minimal 44 px agar memenuhi target sentuh di HP.
const sizes: Record<ButtonSize, string> = {
  sm: "h-11 px-3 text-sm",
  md: "h-11 px-4 text-sm",
  lg: "h-12 px-5 text-base",
};

export function buttonStyles(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string,
) {
  return cn(
    "inline-flex select-none items-center justify-center gap-2 rounded-field font-medium transition-colors duration-150 disabled:opacity-50",
    variants[variant],
    sizes[size],
    className,
  );
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles(variant, size, className)}
      {...props}
    />
  );
}

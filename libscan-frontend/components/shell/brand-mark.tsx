import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";

const sizes = { sm: 32, md: 40, lg: 56 } as const;

export function BrandMark({
  size = "sm",
  href = "/",
  subtitle = true,
  priority = false,
  onDark = false,
  className,
}: {
  size?: keyof typeof sizes;
  href?: string;
  subtitle?: boolean;
  priority?: boolean;
  onDark?: boolean;
  className?: string;
}) {
  const px = sizes[size];

  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 rounded-field", className)}
    >
      {/* Logo berlatar putih pekat, jadi di atas maroon diberi kotak putih. */}
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[6px]",
          onDark && "bg-white p-1",
        )}
      >
        <Image
          src="/image.png"
          alt="Logo Universitas Mulia"
          width={px}
          height={px}
          priority={priority}
          className="shrink-0 object-contain"
        />
      </span>
      <span className="flex flex-col leading-tight">
        <span
          className={cn(
            "font-semibold tracking-tight",
            onDark ? "text-white" : "text-ink",
            size === "lg" ? "text-xl" : "text-base",
          )}
        >
          LibScan
        </span>
        {subtitle ? (
          <span
            className={cn(
              "text-[11px] leading-tight",
              onDark ? "text-brand-200" : "text-muted",
            )}
          >
            Perpustakaan Universitas Mulia
          </span>
        ) : null}
      </span>
    </Link>
  );
}

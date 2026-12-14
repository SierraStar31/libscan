import Link from "next/link";
import { cn } from "@/lib/cn";

export function Pagination({
  page,
  totalPages,
  makeHref,
  className,
}: {
  page: number;
  totalPages: number;
  makeHref: (page: number) => string;
  className?: string;
}) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (value) =>
      value === 1 ||
      value === totalPages ||
      Math.abs(value - page) <= 1,
  );

  const items: Array<number | "gap"> = [];
  pages.forEach((value, index) => {
    if (index > 0 && value - pages[index - 1] > 1) items.push("gap");
    items.push(value);
  });

  return (
    <nav
      aria-label="Navigasi halaman"
      className={cn("flex flex-wrap items-center gap-1.5", className)}
    >
      {page > 1 ? (
        <Link
          href={makeHref(page - 1)}
          rel="prev"
          className="inline-flex h-11 items-center rounded-field border border-line px-3 text-sm text-ink-soft hover:bg-surface"
        >
          Sebelumnya
        </Link>
      ) : null}

      {items.map((item, index) =>
        item === "gap" ? (
          <span key={`gap-${index}`} className="px-1 text-sm text-muted">
            ...
          </span>
        ) : (
          <Link
            key={item}
            href={makeHref(item)}
            aria-current={item === page ? "page" : undefined}
            className={cn(
              "inline-flex size-11 items-center justify-center rounded-field border text-sm",
              item === page
                ? "border-brand-700 bg-brand-700 font-semibold text-white"
                : "border-line text-ink-soft hover:bg-surface",
            )}
          >
            {item}
          </Link>
        ),
      )}

      {page < totalPages ? (
        <Link
          href={makeHref(page + 1)}
          rel="next"
          className="inline-flex h-11 items-center rounded-field border border-line px-3 text-sm text-ink-soft hover:bg-surface"
        >
          Berikutnya
        </Link>
      ) : null}
    </nav>
  );
}

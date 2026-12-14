import Link from "next/link";
import { cn } from "@/lib/cn";

export type TabItem = {
  href: string;
  label: string;
  count?: number;
};

export function TabLinks({
  items,
  current,
  label,
  className,
}: {
  items: TabItem[];
  current: string;
  label: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn("flex gap-1 overflow-x-auto border-b border-line", className)}
    >
      {items.map((item) => {
        const active = item.href === current;
        return (
          <Link
            key={item.href}
            href={item.href}
            role="tab"
            aria-selected={active}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm transition-colors",
              active
                ? "border-brand-700 font-semibold text-brand-700"
                : "border-transparent text-muted hover:border-line hover:text-ink",
            )}
          >
            {item.label}
            {typeof item.count === "number" ? (
              <span className="rounded-badge bg-surface px-1.5 py-0.5 text-xs font-medium text-ink-soft">
                {item.count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}

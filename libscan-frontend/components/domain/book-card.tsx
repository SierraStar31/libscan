import Link from "next/link";
import { AvailabilityBadge } from "./availability-badge";
import type { BookListItem } from "@/lib/queries/books";

export function BookCard({ book, from }: { book: BookListItem; from?: string }) {
  return (
    <Link
      href={from ? `/books/${book.id}?from=${encodeURIComponent(from)}` : `/books/${book.id}`}
      className="group flex h-full flex-col justify-between gap-4 rounded-card border border-line bg-paper p-5 transition-colors hover:border-brand-700/40 hover:bg-brand-50/40"
    >
      <div>
        <p className="text-xs font-medium text-muted">
          {book.category}
        </p>
        <h3 className="mt-1.5 text-base font-semibold leading-snug text-ink group-hover:text-brand-700">
          {book.title}
        </h3>
        <p className="mt-1 text-sm text-ink-soft">{book.author}</p>
      </div>
      <div className="flex items-center justify-between gap-2">
        <AvailabilityBadge
          available={book.available}
          borrowed={book.borrowed}
          reserved={book.reserved}
          waiting={book.waiting}
        />
        <span className="text-xs text-muted">{book.total} eksemplar</span>
      </div>
    </Link>
  );
}

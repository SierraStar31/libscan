import { prisma } from "@/lib/db";
import { PAGE_SIZE } from "@/lib/constants";

export type BookSort = "title_asc" | "title_desc" | "newest";

export type BookListItem = {
  id: string;
  title: string;
  author: string;
  category: string;
  isbn: string | null;
  total: number;
  available: number;
  borrowed: number;
  reserved: number;
  lost: number;
  waiting: number;
};

export type BookListResult = {
  items: BookListItem[];
  total: number;
  page: number;
  totalPages: number;
};

const sortMap: Record<BookSort, object> = {
  title_asc: { title: "asc" },
  title_desc: { title: "desc" },
  newest: { createdAt: "desc" },
};

export function parseSort(value: string | undefined): BookSort {
  if (value === "title_desc" || value === "newest") return value;
  return "title_asc";
}

export async function listBooks(params: {
  q?: string;
  category?: string;
  availableOnly?: boolean;
  sort?: BookSort;
  page?: number;
  limit?: number;
}): Promise<BookListResult> {
  const page = Math.max(1, params.page ?? 1);
  const limit = params.limit ?? PAGE_SIZE;
  const q = params.q?.trim();

  const where = {
    deletedAt: null,
    ...(params.category ? { category: params.category } : {}),
    ...(params.availableOnly
      ? { copies: { some: { status: "AVAILABLE" as const } } }
      : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { author: { contains: q, mode: "insensitive" as const } },
            { isbn: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.book.findMany({
      where,
      orderBy: sortMap[params.sort ?? "title_asc"],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        title: true,
        author: true,
        category: true,
        isbn: true,
        copies: { select: { status: true } },
        _count: {
          select: {
            reservations: { where: { status: "WAITING" } },
          },
        },
      },
    }),
    prisma.book.count({ where }),
  ]);

  const items: BookListItem[] = rows.map((row) => {
    const counts = { AVAILABLE: 0, BORROWED: 0, RESERVED: 0, LOST: 0 };
    for (const copy of row.copies) counts[copy.status] += 1;
    return {
      id: row.id,
      title: row.title,
      author: row.author,
      category: row.category,
      isbn: row.isbn,
      total: row.copies.length,
      available: counts.AVAILABLE,
      borrowed: counts.BORROWED,
      reserved: counts.RESERVED,
      lost: counts.LOST,
      waiting: row._count.reservations,
    };
  });

  return {
    items,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function listCategories() {
  const groups = await prisma.book.groupBy({
    by: ["category"],
    where: { deletedAt: null },
    _count: { _all: true },
    orderBy: { category: "asc" },
  });

  return groups.map((group) => ({
    category: group.category,
    count: group._count._all,
  }));
}

export async function getBookDetail(id: string) {
  const book = await prisma.book.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true,
      title: true,
      author: true,
      category: true,
      isbn: true,
      price: true,
      copies: {
        select: { id: true, code: true, status: true },
        orderBy: { code: "asc" },
      },
      _count: {
        select: { reservations: { where: { status: "WAITING" } } },
      },
    },
  });

  if (!book) return null;

  const counts = { AVAILABLE: 0, BORROWED: 0, RESERVED: 0, LOST: 0 };
  for (const copy of book.copies) counts[copy.status] += 1;

  return {
    id: book.id,
    title: book.title,
    author: book.author,
    category: book.category,
    isbn: book.isbn,
    price: book.price,
    copies: book.copies,
    total: book.copies.length,
    available: counts.AVAILABLE,
    borrowed: counts.BORROWED,
    reserved: counts.RESERVED,
    lost: counts.LOST,
    waiting: book._count.reservations,
  };
}

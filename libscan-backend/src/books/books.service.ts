import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { fail } from "../common/errors";
import { buildMeta, parsePage } from "../common/pagination";
import { PAGE_SIZE } from "../config/constants";

export type BookSort = "title_asc" | "title_desc" | "newest";

const sortMap: Record<BookSort, object> = {
  title_asc: { title: "asc" },
  title_desc: { title: "desc" },
  newest: { createdAt: "desc" },
};

export function parseSort(value: string | undefined): BookSort {
  if (value === "title_desc" || value === "newest") return value;
  return "title_asc";
}

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async list(params: {
    q?: string;
    category?: string;
    availableOnly?: string;
    sort?: string;
    page?: string;
    limit?: string;
  }) {
    const { page, limit, skip } = parsePage(
      params.page,
      params.limit ?? PAGE_SIZE,
    );
    const q = params.q?.trim();

    const where = {
      deletedAt: null,
      ...(params.category ? { category: params.category } : {}),
      ...(params.availableOnly === "true" || params.availableOnly === "1"
        ? { copies: { some: { status: "AVAILABLE" as const } } }
        : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q } },
              { author: { contains: q } },
              { isbn: { contains: q } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.book.findMany({
        where,
        orderBy: sortMap[parseSort(params.sort)],
        skip,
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
      this.prisma.book.count({ where }),
    ]);

    const data = rows.map((row) => {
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

    return { data, meta: buildMeta(page, limit, total) };
  }

  async categories() {
    const groups = await this.prisma.book.groupBy({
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

  async detail(id: string) {
    const book = await this.prisma.book.findFirst({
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

    if (!book) fail("NOT_FOUND", "Buku tidak ditemukan");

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
}

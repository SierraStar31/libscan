import { serverJson } from "@/lib/api";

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

export function parseSort(value: string | undefined): BookSort {
  if (value === "title_desc" || value === "newest") return value;
  return "title_asc";
}

type BackendPage<T> = {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export async function listBooks(params: {
  q?: string;
  category?: string;
  availableOnly?: boolean;
  sort?: BookSort;
  page?: number;
  limit?: number;
}): Promise<BookListResult> {
  const query = new URLSearchParams();
  if (params.q?.trim()) query.set("q", params.q.trim());
  if (params.category) query.set("category", params.category);
  if (params.availableOnly) query.set("availableOnly", "true");
  if (params.sort) query.set("sort", params.sort);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const result = await serverJson<BackendPage<BookListItem>>(
    `/api/books?${query.toString()}`,
  );

  if (!result) {
    return { items: [], total: 0, page: 1, totalPages: 1 };
  }

  return {
    items: result.data,
    total: result.meta.total,
    page: result.meta.page,
    totalPages: Math.max(1, result.meta.totalPages),
  };
}

export async function listCategories() {
  const result = await serverJson<{ category: string; count: number }[]>(
    "/api/books/categories",
  );
  return result ?? [];
}

export async function getBookDetail(id: string) {
  return serverJson<{
    id: string;
    title: string;
    author: string;
    category: string;
    isbn: string | null;
    price: number;
    copies: { id: string; code: string; status: string }[];
    total: number;
    available: number;
    borrowed: number;
    reserved: number;
    lost: number;
    waiting: number;
  }>(`/api/books/${id}`);
}

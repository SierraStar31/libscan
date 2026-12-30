import { serverJson } from "@/lib/api";

export type LoanFilter = {
  status?: "active" | "returned" | "lost";
  overdue?: boolean;
  q?: string;
  sort?: "due_asc" | "borrowed_desc" | "late_desc";
  page?: number;
  limit?: number;
};

type BackendPage<T> = {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export async function getLoanSummary() {
  return (
    (await serverJson<{
      active: number;
      overdue: number;
      dueToday: number;
      returnedLast7Days: number;
      lost: number;
    }>("/api/loans/summary")) ?? {
      active: 0,
      overdue: 0,
      dueToday: 0,
      returnedLast7Days: 0,
      lost: 0,
    }
  );
}

export async function listLoans(filter: LoanFilter) {
  const query = new URLSearchParams();
  if (filter.status) query.set("status", filter.status);
  if (filter.overdue) query.set("overdue", "true");
  if (filter.q) query.set("q", filter.q);
  if (filter.sort) query.set("sort", filter.sort);
  if (filter.page) query.set("page", String(filter.page));
  if (filter.limit) query.set("limit", String(filter.limit));

  const result = await serverJson<
    BackendPage<{
      id: string;
      status: string;
      borrowedAt: string;
      dueDate: string;
      returnedAt: string | null;
      lostAt: string | null;
      renewCount: number;
      daysLate: number;
      estimatedFine: number;
      user: { name: string; nim: string | null };
      copy: { code: string; book: { title: string; price: number } };
      fine: { amount: number; paid: boolean; type: string } | null;
    }>
  >(`/api/loans?${query.toString()}`);

  if (!result) return { items: [], total: 0, page: 1, totalPages: 1 };

  return {
    items: result.data,
    total: result.meta.total,
    page: result.meta.page,
    totalPages: Math.max(1, result.meta.totalPages),
  };
}

export async function getLoanDetail(id: string) {
  return serverJson<{
    id: string;
    status: string;
    borrowedAt: string;
    dueDate: string;
    returnedAt: string | null;
    lostAt: string | null;
    renewCount: number;
    user: { id: string; name: string; nim: string | null };
    copy: {
      code: string;
      book: { id: string; title: string; author: string; price: number };
    };
    returnedBy: { name: string } | null;
    lostBy: { name: string } | null;
    fine: {
      id: string;
      type: string;
      amount: number;
      paid: boolean;
      paidAt: string | null;
      note: string | null;
      paidBy: { name: string } | null;
    } | null;
  }>(`/api/loans/${id}`);
}

export async function getFineSummary() {
  return (
    (await serverJson<{
      unpaidTotal: number;
      unpaidCount: number;
      membersWithUnpaid: number;
      paidLast7DaysTotal: number;
    }>("/api/fines/summary")) ?? {
      unpaidTotal: 0,
      unpaidCount: 0,
      membersWithUnpaid: 0,
      paidLast7DaysTotal: 0,
    }
  );
}

export async function listFines(filter: {
  paid?: "unpaid" | "paid" | "all";
  type?: "LATE" | "LOST";
  q?: string;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();
  if (filter.paid) query.set("paid", filter.paid);
  if (filter.type) query.set("type", filter.type);
  if (filter.q) query.set("q", filter.q);
  if (filter.page) query.set("page", String(filter.page));
  if (filter.limit) query.set("limit", String(filter.limit));

  const result = await serverJson<
    BackendPage<{
      id: string;
      type: "LATE" | "LOST";
      amount: number;
      paid: boolean;
      paidAt: string | null;
      createdAt: string;
      note: string | null;
      paidBy: { name: string } | null;
      loan: {
        id: string;
        user: { id: string; name: string; nim: string | null };
        copy: { book: { title: string } };
      };
    }>
  >(`/api/fines?${query.toString()}`);

  if (!result) return { items: [], total: 0, page: 1, totalPages: 1 };

  return {
    items: result.data,
    total: result.meta.total,
    page: result.meta.page,
    totalPages: Math.max(1, result.meta.totalPages),
  };
}

/** Cari anggota + total denda belum lunas (untuk tombol "Lunasi semua"). */
export async function searchMemberFine(q: string) {
  return serverJson<{
    member: { id: string; name: string; nim: string | null };
    unpaidTotal: number;
    unpaidCount: number;
  }>(`/api/admin/users/fine-lookup?q=${encodeURIComponent(q)}`);
}

export async function listAdminBooks(filter: {
  q?: string;
  category?: string;
  includeHidden?: boolean;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();
  if (filter.q) query.set("q", filter.q);
  if (filter.category) query.set("category", filter.category);
  if (filter.includeHidden) query.set("includeHidden", "true");
  if (filter.page) query.set("page", String(filter.page));
  if (filter.limit) query.set("limit", String(filter.limit));

  const result = await serverJson<
    BackendPage<{
      id: string;
      title: string;
      author: string;
      category: string;
      isbn: string | null;
      price: number;
      deletedAt: string | null;
      hidden: boolean;
      total: number;
      AVAILABLE: number;
      BORROWED: number;
      RESERVED: number;
      LOST: number;
    }>
  >(`/api/admin/books?${query.toString()}`);

  if (!result) return { items: [], total: 0, page: 1, totalPages: 1 };

  return {
    items: result.data,
    total: result.meta.total,
    page: result.meta.page,
    totalPages: Math.max(1, result.meta.totalPages),
  };
}

export async function getAdminBookDetail(id: string) {
  return serverJson<{
    id: string;
    title: string;
    author: string;
    category: string;
    isbn: string | null;
    price: number;
    deletedAt: string | null;
    hidden: boolean;
    copies: Array<{
      id: string;
      code: string;
      status: string;
      qrPrintedAt: string | null;
      _count: { loans: number };
    }>;
  }>(`/api/admin/books/${id}`);
}

export async function listCategoriesAdmin() {
  const result = await serverJson<{ category: string; count: number }[]>(
    "/api/admin/books/categories/suggest",
  );
  return result ?? [];
}

export async function listAdminUsers(filter: {
  q?: string;
  role?: string;
  status?: string;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();
  if (filter.q) query.set("q", filter.q);
  if (filter.role) query.set("role", filter.role);
  if (filter.status) query.set("status", filter.status);
  if (filter.page) query.set("page", String(filter.page));
  if (filter.limit) query.set("limit", String(filter.limit));

  const result = await serverJson<
    BackendPage<{
      id: string;
      name: string;
      nim: string | null;
      email: string;
      role: string;
      status: string;
      createdAt: string;
    }> & { activeAdminCount: number }
  >(`/api/admin/users?${query.toString()}`);

  if (!result) {
    return { items: [], total: 0, page: 1, totalPages: 1, activeAdminCount: 0 };
  }

  return {
    items: result.data,
    total: result.meta.total,
    page: result.meta.page,
    totalPages: Math.max(1, result.meta.totalPages),
    activeAdminCount: result.activeAdminCount,
  };
}

export type PageMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type Page<T> = { data: T[]; meta: PageMeta };

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 100;

export function parsePage(pageRaw?: string | number, limitRaw?: string | number) {
  const page = Math.max(1, Math.floor(Number(pageRaw) || 1));
  const limit = Math.min(
    MAX_LIMIT,
    Math.max(1, Math.floor(Number(limitRaw) || DEFAULT_LIMIT)),
  );
  return { page, limit, skip: (page - 1) * limit };
}

export function buildMeta(page: number, limit: number, total: number): PageMeta {
  return {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}

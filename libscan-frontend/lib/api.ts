// Base URL backend NestJS. Default: http://localhost:4000
export const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ??
  process.env.API_BASE_URL ??
  "http://localhost:4000";

export function backendPath(path: string) {
  return `${BACKEND_URL}${path}`;
}

type FetchInit = RequestInit & { token?: string | null };

/**
 * Panggil backend dari server (Server Component / Route Handler), meneruskan
 * cookie sesi sebagai Authorization: Bearer. Dipakai agar tidak perlu loopback
 * lewat route handler proxy.
 */
export async function backendFetch(
  path: string,
  init: FetchInit = {},
): Promise<Response> {
  const { token, headers, ...rest } = init;
  return fetch(backendPath(path.startsWith("/") ? path : `/${path}`), {
    ...rest,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(headers ?? {}),
    },
    cache: "no-store",
  });
}

/** Seperti backendFetch, tetapi membaca cookie sesi dari request saat ini. */
export async function serverFetch(
  path: string,
  init: FetchInit = {},
): Promise<Response> {
  const { getSessionCookie } = await import("@/lib/auth/session");
  const token = init.token ?? (await getSessionCookie());
  return backendFetch(path, { ...init, token });
}

/**
 * GET JSON dari backend dengan cookie sesi. Mengembalikan `null` bila respons
 * bukan 2xx, supaya halaman bisa menampilkan notFound()/empty state.
 */
export async function serverJson<T>(
  path: string,
  init: FetchInit = {},
): Promise<T | null> {
  const response = await serverFetch(path, init);
  if (!response.ok) return null;
  return (await response.json()) as T;
}

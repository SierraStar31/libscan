import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmForm } from "@/components/domain/confirm-form";
import { CreateUserButton } from "@/components/domain/create-user-button";
import { RoleChangeButton } from "@/components/domain/role-change-button";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { setStatusAction } from "@/lib/actions/users";
import { requireRole } from "@/lib/auth/guard";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const instant = false;

export const metadata: Metadata = {
  title: "Kelola akun",
};

const roleLabels: Record<string, string> = {
  MEMBER: "Anggota",
  STAFF: "Petugas",
  ADMIN: "Admin",
};

const statusBadges: Record<
  string,
  { label: string; tone: "success" | "warning" | "neutral" }
> = {
  ACTIVE: { label: "Aktif", tone: "success" },
  PENDING: { label: "Menunggu verifikasi", tone: "warning" },
  INACTIVE: { label: "Nonaktif", tone: "neutral" },
};

export default async function AdminUsersPage({
  searchParams,
}: PageProps<"/admin/users">) {
  const admin = await requireRole(["ADMIN"]);
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const role =
    params.role === "MEMBER" || params.role === "STAFF" || params.role === "ADMIN"
      ? params.role
      : undefined;
  const status =
    params.status === "ACTIVE" || params.status === "PENDING" || params.status === "INACTIVE"
      ? params.status
      : undefined;
  const page = Math.max(1, Number(params.page) || 1);
  const limit = 20;

  const where = {
    ...(role ? { role: role as "MEMBER" | "STAFF" | "ADMIN" } : {}),
    ...(status ? { status: status as "ACTIVE" | "PENDING" | "INACTIVE" } : {}),
    ...(q
      ? {
          OR: [
            { nim: { startsWith: q } },
            { name: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [users, total, activeAdminCount] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [{ role: "asc" }, { name: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        name: true,
        nim: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.user.count({ where }),
    prisma.user.count({ where: { role: "ADMIN", status: "ACTIVE" } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const makeHref = (nextPage: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (role) sp.set("role", role);
    if (status) sp.set("status", status);
    if (nextPage > 1) sp.set("page", String(nextPage));
    const query = sp.toString();
    return query ? `/admin/users?${query}` : "/admin/users";
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl tracking-tight text-ink">Kelola akun</h1>
          <p className="mt-1 text-sm text-muted">
            Akun tidak pernah dihapus, hanya dinonaktifkan.
          </p>
        </div>
        <CreateUserButton />
      </div>

      {params.saved ? <Alert tone="success">{String(params.saved)}</Alert> : null}
      {params.error ? <Alert tone="danger">{String(params.error)}</Alert> : null}

      <form
        method="get"
        action="/admin/users"
        className="grid gap-2 rounded-card border border-line bg-paper p-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_auto]"
      >
        <Field id="q" label="Cari akun">
          <div className="relative">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            />
            <Input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Cari NIM, nama, atau email"
              className="pl-9"
            />
          </div>
        </Field>
        <Field id="role" label="Peran">
          <Select id="role" name="role" defaultValue={role ?? ""}>
            <option value="">Semua peran</option>
            <option value="MEMBER">Anggota</option>
            <option value="STAFF">Petugas</option>
            <option value="ADMIN">Admin</option>
          </Select>
        </Field>
        <Field id="status" label="Status">
          <Select id="status" name="status" defaultValue={status ?? ""}>
            <option value="">Semua status</option>
            <option value="ACTIVE">Aktif</option>
            <option value="PENDING">Menunggu verifikasi</option>
            <option value="INACTIVE">Nonaktif</option>
          </Select>
        </Field>
        <button
          type="submit"
          className={buttonStyles("primary", "md", "self-end")}
        >
          Terapkan
        </button>
      </form>

      {users.length === 0 ? (
        <EmptyState
          title="Tidak ada akun yang cocok"
          description="Ubah kata kunci atau filter peran dan status."
          action={
            <Link href="/admin/users" className={buttonStyles("secondary", "md")}>
              Hapus filter
            </Link>
          }
        />
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <THead>
                <TR>
                  <TH>Nama</TH>
                  <TH>NIM</TH>
                  <TH>Email</TH>
                  <TH>Peran</TH>
                  <TH>Status</TH>
                  <TH>Dibuat</TH>
                  <TH>Tindakan</TH>
                </TR>
              </THead>
              <TBody>
                {users.map((user) => {
                  const isSelf = user.id === admin.id;
                  const isLastAdmin =
                    user.role === "ADMIN" &&
                    user.status === "ACTIVE" &&
                    activeAdminCount <= 1;
                  const selfReason = isSelf
                    ? "Tidak dapat mengubah akun sendiri"
                    : null;
                  const statusBadge = statusBadges[user.status];

                  return (
                    <TR key={user.id}>
                      <TD className="font-medium text-ink">{user.name}</TD>
                      <TD>{user.nim ?? "-"}</TD>
                      <TD className="text-xs">{user.email}</TD>
                      <TD>
                        <Badge tone={user.role === "ADMIN" ? "brand" : "neutral"}>
                          {roleLabels[user.role]}
                        </Badge>
                      </TD>
                      <TD>
                        <Badge tone={statusBadge?.tone ?? "neutral"}>
                          {statusBadge?.label ?? user.status}
                        </Badge>
                      </TD>
                      <TD>{formatDate(user.createdAt)}</TD>
                      <TD>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <RoleChangeButton
                            userId={user.id}
                            name={user.name}
                            role={user.role}
                            disabledReason={isSelf ? selfReason : null}
                          />

                          {user.status === "PENDING" ? (
                            <span className="text-xs text-muted">
                              Diaktifkan lewat link verifikasi email
                            </span>
                          ) : isSelf || isLastAdmin ? (
                            <span className="text-xs text-muted">
                              {isSelf ? selfReason : "Admin aktif terakhir"}
                            </span>
                          ) : user.status === "ACTIVE" ? (
                            <ConfirmForm
                              action={setStatusAction}
                              fields={{ userId: user.id, status: "INACTIVE" }}
                              triggerLabel="Nonaktifkan"
                              title="Nonaktifkan akun"
                              description={`Nonaktifkan ${user.name}? Akun tidak bisa masuk sampai diaktifkan lagi.`}
                              confirmLabel="Nonaktifkan"
                            />
                          ) : (
                            <ConfirmForm
                              action={setStatusAction}
                              fields={{ userId: user.id, status: "ACTIVE" }}
                              triggerLabel="Aktifkan"
                              title="Aktifkan akun"
                              description={`Aktifkan kembali ${user.name}?`}
                              confirmLabel="Aktifkan"
                              variant="primary"
                            />
                          )}
                        </div>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </div>

          <ul className="grid gap-2 md:hidden">
            {users.map((user) => (
              <li key={user.id} className="rounded-card border border-line bg-paper p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{user.name}</p>
                    <p className="text-xs text-muted">{user.email}</p>
                  </div>
                  <Badge tone={user.role === "ADMIN" ? "brand" : "neutral"}>
                    {roleLabels[user.role]}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {user.nim ?? "tanpa NIM"} ·{" "}
                  {statusBadges[user.status]?.label ?? user.status}
                </p>
              </li>
            ))}
          </ul>

          <Pagination page={page} totalPages={totalPages} makeHref={makeHref} />
        </>
      )}
    </div>
  );
}

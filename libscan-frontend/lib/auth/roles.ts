export type SessionRole = "MEMBER" | "STAFF" | "ADMIN";

export const roleLabels: Record<string, string> = {
  MEMBER: "Anggota",
  STAFF: "Petugas",
  ADMIN: "Admin",
};

/** Halaman awal tiap peran. Aman dipakai di server maupun klien. */
export function homeForRole(role: SessionRole) {
  return role === "MEMBER" ? "/books" : "/admin/dashboard";
}

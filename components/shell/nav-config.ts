import type { IconName } from "@/components/ui/icons";

export type Role = "MEMBER" | "STAFF" | "ADMIN";

export type NavItem = {
  href: string;
  label: string;
  icon: IconName;
};

export const memberNav: NavItem[] = [
  { href: "/books", label: "Katalog", icon: "book" },
  { href: "/scan", label: "Pindai", icon: "scan" },
  { href: "/my-loans", label: "Pinjaman Saya", icon: "loans" },
  { href: "/my-reservations", label: "Reservasi Saya", icon: "reservation" },
];

export const staffNav: NavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/admin/return", label: "Pengembalian", icon: "returns" },
  { href: "/admin/loans", label: "Pinjaman", icon: "loans" },
  { href: "/admin/fines", label: "Denda", icon: "fines" },
  { href: "/admin/books", label: "Koleksi", icon: "collection" },
];

export const adminNav: NavItem[] = [
  { href: "/admin/users", label: "Kelola Akun", icon: "users" },
];

export function navForRole(role: Role): NavItem[] {
  if (role === "MEMBER") return memberNav;
  return role === "ADMIN" ? [...staffNav, ...adminNav] : staffNav;
}

export function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function homeForRole(role: Role) {
  return role === "MEMBER" ? "/books" : "/admin/dashboard";
}

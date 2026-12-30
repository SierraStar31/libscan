"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import axios from "axios";
import { BrandMark } from "@/components/shell/brand-mark";
import {
  isActivePath,
  memberNav,
  navForRole,
  type NavItem,
  type Role,
} from "@/components/shell/nav-config";
import { buttonStyles } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

export type ShellUser = {
  name: string;
  role: Role;
};

type AppShellProps = {
  user: ShellUser | null;
  children: ReactNode;
};

function PublicHeader() {
  return (
    <header className="shell-dark border-b border-white/15 bg-brand-800">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <BrandMark priority onDark />
        <nav
          aria-label="Navigasi utama"
          className="flex items-center gap-1 sm:gap-2"
        >
          <Link
            href="/books"
            className="hidden rounded-field px-3 py-2 text-sm font-medium text-brand-200 hover:bg-white/10 hover:text-white sm:inline-flex"
          >
            Katalog
          </Link>
          <Link href="/login" className={buttonStyles("onDark", "sm")}>
            Masuk
          </Link>
          <Link href="/register" className={buttonStyles("inverse", "sm")}>
            Daftar
          </Link>
        </nav>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="shell-dark border-t border-white/15 bg-brand-800">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm space-y-3">
          <BrandMark onDark />
          <p className="text-sm leading-relaxed text-brand-200">
            Peminjaman mandiri buku perpustakaan kampus. Pindai QR di buku,
            pinjam dari HP, dan pantau jatuh tempo tanpa antre di meja petugas.
          </p>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Jelajahi</p>
          <ul className="mt-2.5 space-y-2 text-brand-200">
            <li>
              <Link href="/books" className="hover:text-white">
                Katalog buku
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-white">
                Masuk
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-white">
                Daftar anggota
              </Link>
            </li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Bantuan</p>
          <ul className="mt-2.5 space-y-2 text-brand-200">
            <li>
              <Link href="/#cara-kerja" className="hover:text-white">
                Cara meminjam
              </Link>
            </li>
            <li>
              <Link href="/#aturan" className="hover:text-white">
                Aturan pinjam
              </Link>
            </li>
            <li>
              <Link href="/forgot-password" className="hover:text-white">
                Lupa password
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/15 px-4 py-4 sm:px-6">
        <p className="mx-auto w-full max-w-6xl text-xs text-brand-200">
          LibScan, Perpustakaan Universitas Mulia.
        </p>
      </div>
    </footer>
  );
}

function NavLink({
  item,
  pathname,
  variant,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  variant: "header" | "sidebar";
  onNavigate?: () => void;
}) {
  const active = isActivePath(pathname, item.href);

  if (variant === "sidebar") {
    return (
      <Link
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex min-h-11 items-center gap-3 rounded-field px-3 text-sm transition-colors",
          active
            ? "bg-white font-semibold text-brand-800"
            : "text-brand-200 hover:bg-white/10 hover:text-white",
        )}
      >
        <Icon name={item.icon} className="size-5 shrink-0" />
        <span>{item.label}</span>
      </Link>
    );
  }

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-11 items-center gap-2 rounded-field px-3 text-sm transition-colors",
        active
          ? "bg-white font-semibold text-brand-800"
          : "text-brand-200 hover:bg-white/10 hover:text-white",
      )}
    >
      <Icon name={item.icon} className="size-4" />
      {item.label}
    </Link>
  );
}

function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function logout() {
    setPending(true);
    try {
      await axios.post("/api/session/logout");
    } catch {
      // Tetap lanjut ke halaman masuk; cookie sesi dihapus server Next.
    }
    router.replace("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={() => void logout()}
      disabled={pending}
      className={buttonStyles("onDark", "sm")}
    >
      <Icon name="logout" className="size-4" />
      {pending ? "Keluar..." : "Keluar"}
    </button>
  );
}

function MemberShell({
  user,
  children,
}: {
  user: ShellUser;
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="shell-dark sticky top-0 z-30 border-b border-white/15 bg-brand-800">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-4 sm:px-6">
          <BrandMark subtitle={false} onDark />
          <nav
            aria-label="Navigasi anggota"
            className="hidden items-center gap-1 md:flex"
          >
            {memberNav.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                pathname={pathname}
                variant="header"
              />
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden max-w-32 truncate text-sm text-brand-200 sm:inline">
              {user.name}
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main id="konten" className="flex-1 pb-20 md:pb-0">
        {children}
      </main>

      <nav
        aria-label="Navigasi bawah"
        className="shell-dark fixed inset-x-0 bottom-0 z-30 border-t border-white/15 bg-brand-800 md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-4">
          {memberNav.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-2 text-xs transition-colors",
                    active
                      ? "bg-white/10 font-semibold text-white"
                      : "text-brand-200 hover:bg-white/5 hover:text-white",
                  )}
                >
                  <Icon name={item.icon} className="size-5" />
                  <span className="text-center leading-tight">
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

function StaffShell({
  user,
  children,
}: {
  user: ShellUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const items = navForRole(user.role);

  useEffect(() => {
    if (!open) return;
    const drawer = drawerRef.current;
    const focusables = () => {
      if (!drawer) return [];
      return Array.from(
        drawer.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
    };
    focusables()[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;
      const list = focusables();
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [open]);

  const sidebarContent = (
    <>
      <div className="border-b border-white/15 px-4 py-4">
        <BrandMark onDark />
      </div>
      <nav aria-label="Navigasi petugas" className="flex-1 space-y-1 p-3">
        {items.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            pathname={pathname}
            variant="sidebar"
            onNavigate={() => setOpen(false)}
          />
        ))}
      </nav>
      <div className="border-t border-white/15 p-3">
        <p className="truncate px-1 text-sm font-medium text-white">
          {user.name}
        </p>
        <p className="px-1 pb-2 text-xs text-brand-200">
          {user.role === "ADMIN" ? "Admin" : "Petugas"}
        </p>
        <LogoutButton />
      </div>
    </>
  );

  return (
    <div className="min-h-dvh bg-surface">
      <aside className="shell-dark fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/15 bg-brand-800 lg:flex">
        {sidebarContent}
      </aside>

      <div className="lg:pl-64">
        <header className="shell-dark sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-white/15 bg-brand-800 px-4 lg:hidden">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-label="Buka menu navigasi"
            className="inline-flex size-11 items-center justify-center rounded-field text-brand-200 hover:bg-white/10 hover:text-white"
          >
            <Icon name="menu" className="size-5" />
          </button>
          <BrandMark subtitle={false} onDark />
        </header>

        <main
          id="konten"
          className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6"
        >
          {children}
        </main>
      </div>

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={() => {
              setOpen(false);
              triggerRef.current?.focus();
            }}
            className="absolute inset-0 bg-ink/45"
          />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi"
            className="shell-dark absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-brand-800 shadow-xl"
          >
            {sidebarContent}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function AppShell({ user, children }: AppShellProps) {
  if (!user) {
    return (
      <div className="flex min-h-dvh flex-col bg-paper">
        <PublicHeader />
        <main id="konten" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (user.role === "MEMBER") {
    return <MemberShell user={user}>{children}</MemberShell>;
  }

  return <StaffShell user={user}>{children}</StaffShell>;
}

import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/shell/brand-mark";
import { buttonStyles } from "@/components/ui/button";
import { getSessionUser, homeForRole } from "@/lib/auth/guard";

export const instant = false;

export const metadata: Metadata = {
  title: "Akses ditolak",
};

export default async function AccessDeniedPage() {
  const user = await getSessionUser();
  const home = user ? homeForRole(user.role) : "/login";

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <header className="shell-dark border-b border-white/15 bg-brand-800">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
          <BrandMark size="md" onDark />
        </div>
      </header>
      <main id="konten" className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-card border border-line bg-paper p-6 text-center">
          <h1 className="text-xl font-semibold text-ink">Akses ditolak</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Halaman ini hanya untuk peran tertentu. Akunmu tidak memiliki akses ke
            bagian ini.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link href={home} className={buttonStyles("primary", "md")}>
              Kembali ke beranda
            </Link>
            <Link href="/login" className={buttonStyles("secondary", "md")}>
              Masuk dengan akun lain
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

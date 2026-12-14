import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { getSessionUser, homeForRole } from "@/lib/auth/guard";

export const instant = false;

export const metadata: Metadata = {
  title: "Masuk",
};

const demoAccounts = [
  {
    label: "Anggota",
    email: "2412005@students.universitasmulia.ac.id",
    hint: "Rina Aulia",
  },
  {
    label: "Petugas",
    email: "budi@perpustakaan.example.ac.id",
    hint: "Budi Santoso",
  },
  {
    label: "Admin",
    email: "admin@perpustakaan.example.ac.id",
    hint: "Sari Wulandari",
  },
];

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const user = await getSessionUser();
  if (user) redirect(homeForRole(user.role));

  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;

  return (
    <LoginForm
      next={next}
      verified={params.verified === "1"}
      reset={params.reset === "1"}
      sessionExpired={params.expired === "1"}
      demoMode={process.env.DEMO_MODE === "true"}
      demoAccounts={demoAccounts}
    />
  );
}

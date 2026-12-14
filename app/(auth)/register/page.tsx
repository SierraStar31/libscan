import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "./register-form";
import { getSessionUser, homeForRole } from "@/lib/auth/guard";

export const instant = false;

export const metadata: Metadata = {
  title: "Daftar",
};

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) redirect(homeForRole(user.role));

  return <RegisterForm />;
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ForgotPasswordForm } from "./forgot-form";
import { getSessionUser, homeForRole } from "@/lib/auth/guard";

export const instant = false;

export const metadata: Metadata = {
  title: "Lupa password",
};

export default async function ForgotPasswordPage() {
  const user = await getSessionUser();
  if (user) redirect(homeForRole(user.role));

  return <ForgotPasswordForm />;
}

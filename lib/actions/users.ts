"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { requireRole } from "@/lib/auth/guard";
import { normalizeEmail, validatePassword } from "@/lib/validation";

export type UserFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: string;
};

export async function createStaffAction(
  _prev: UserFormState,
  formData: FormData,
): Promise<UserFormState> {
  await requireRole(["ADMIN"]);

  const name = String(formData.get("name") ?? "").trim();
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "");

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "Nama wajib diisi";
  if (!email) fieldErrors.email = "Email wajib diisi";
  else if (!email.includes("@")) fieldErrors.email = "Format email tidak valid";
  const passwordError = validatePassword(password);
  if (passwordError) fieldErrors.password = passwordError;
  if (role !== "STAFF" && role !== "ADMIN") {
    fieldErrors.role = "Peran harus Petugas atau Admin";
  }

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) {
    return { fieldErrors: { email: "Email sudah dipakai akun lain" } };
  }

  await prisma.user.create({
    data: {
      name,
      email,
      password: await hashPassword(password),
      role: role === "ADMIN" ? "ADMIN" : "STAFF",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    },
  });

  revalidatePath("/admin/users");

  return {
    success:
      "Akun dibuat. Berikan email dan password awal kepada yang bersangkutan; minta ia memakai Lupa password untuk menetapkan password sendiri.",
  };
}

async function otherActiveAdmins(targetId: string) {
  return prisma.user.count({
    where: {
      role: "ADMIN",
      status: "ACTIVE",
      id: { not: targetId },
    },
  });
}

export async function changeRoleAction(
  _prev: UserFormState,
  formData: FormData,
): Promise<UserFormState> {
  const admin = await requireRole(["ADMIN"]);
  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "");

  if (role !== "MEMBER" && role !== "STAFF" && role !== "ADMIN") {
    return { error: "Peran tidak dikenal" };
  }
  if (userId === admin.id) {
    return { error: "Admin tidak dapat mengubah peran dirinya sendiri" };
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, status: true },
  });
  if (!target) return { error: "Akun tidak ditemukan" };

  if (
    target.role === "ADMIN" &&
    target.status === "ACTIVE" &&
    role !== "ADMIN" &&
    (await otherActiveAdmins(target.id)) === 0
  ) {
    return { error: "Harus ada minimal satu admin aktif" };
  }

  await prisma.user.update({ where: { id: userId }, data: { role } });
  revalidatePath("/admin/users");

  return { success: "Peran diperbarui" };
}

export async function setStatusAction(formData: FormData) {
  const admin = await requireRole(["ADMIN"]);
  const userId = String(formData.get("userId") ?? "");
  const status = String(formData.get("status") ?? "");

  if (userId === admin.id) {
    redirectBack("Admin tidak dapat mengubah status dirinya sendiri");
  }
  if (status !== "ACTIVE" && status !== "INACTIVE") {
    redirectBack("Status tidak dikenal");
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, status: true, emailVerifiedAt: true },
  });

  if (!target) redirectBack("Akun tidak ditemukan");

  if (target.status === "PENDING" && status === "ACTIVE") {
    redirectBack("Akun PENDING hanya aktif lewat link verifikasi email");
  }

  if (target.role === "MEMBER" && status === "ACTIVE" && !target.emailVerifiedAt) {
    redirectBack("Anggota belum memverifikasi email");
  }

  if (
    target.role === "ADMIN" &&
    target.status === "ACTIVE" &&
    status === "INACTIVE" &&
    (await otherActiveAdmins(target.id)) === 0
  ) {
    redirectBack("Harus ada minimal satu admin aktif");
  }

  await prisma.user.update({ where: { id: userId }, data: { status } });
  revalidatePath("/admin/users");
  redirectBack(null, "Status diperbarui");
}

function redirectBack(error: string | null, success?: string): never {
  const params = new URLSearchParams();
  if (error) params.set("error", error);
  if (success) params.set("saved", success);
  const query = params.toString();
  redirect(query ? `/admin/users?${query}` : "/admin/users");
}

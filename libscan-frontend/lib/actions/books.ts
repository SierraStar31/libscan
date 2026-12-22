"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/guard";

export type BookFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

const MAX_PRICE = 50_000_000;
const MIN_PRICE = 1_000;

function normalizeIsbn(value: string) {
  return value.replace(/[-\s]/g, "");
}

function validateBookInput(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const author = String(formData.get("author") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim().replace(/\s+/g, " ");
  const priceRaw = String(formData.get("price") ?? "").replace(/[^\d]/g, "");
  const isbnRaw = String(formData.get("isbn") ?? "").trim();

  const fieldErrors: Record<string, string> = {};

  if (!title) fieldErrors.title = "Judul wajib diisi";
  else if (title.length > 200) fieldErrors.title = "Judul maksimal 200 karakter";

  if (!author) fieldErrors.author = "Penulis wajib diisi";
  else if (author.length > 150) fieldErrors.author = "Penulis maksimal 150 karakter";

  if (!category) fieldErrors.category = "Kategori wajib diisi";
  else if (category.length > 60) fieldErrors.category = "Kategori maksimal 60 karakter";

  const price = Number(priceRaw);
  if (!priceRaw) fieldErrors.price = "Harga wajib diisi";
  else if (!Number.isFinite(price) || price < MIN_PRICE || price > MAX_PRICE) {
    fieldErrors.price = "Harga antara Rp1.000 dan Rp50.000.000";
  }

  const isbn = isbnRaw ? normalizeIsbn(isbnRaw) : "";
  if (isbn && !/^\d{10}$|^\d{13}$/.test(isbn)) {
    fieldErrors.isbn = "ISBN harus 10 atau 13 digit angka";
  }

  return {
    fieldErrors,
    data: {
      title,
      author,
      category,
      price,
      isbn: isbn || null,
    },
  };
}

export async function createBookAction(
  _prev: BookFormState,
  formData: FormData,
): Promise<BookFormState> {
  await requireRole(["STAFF", "ADMIN"]);
  const { fieldErrors, data } = validateBookInput(formData);
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const duplicate = await prisma.book.findFirst({
    where: {
      deletedAt: null,
      title: { equals: data.title, mode: "insensitive" },
      author: { equals: data.author, mode: "insensitive" },
    },
    select: { id: true },
  });

  if (duplicate && formData.get("confirmDuplicate") !== "true") {
    return {
      error: "Judul dan penulis ini sudah ada. Tetap simpan?",
      fieldErrors: { confirmDuplicate: duplicate.id },
    };
  }

  const created = await prisma.book.create({ data });
  revalidatePath("/admin/books");
  redirect(`/admin/books/${created.id}`);
}

export async function updateBookAction(
  _prev: BookFormState,
  formData: FormData,
): Promise<BookFormState> {
  await requireRole(["STAFF", "ADMIN"]);
  const bookId = String(formData.get("bookId") ?? "");
  const { fieldErrors, data } = validateBookInput(formData);
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  await prisma.book.update({ where: { id: bookId }, data });
  revalidatePath("/admin/books");
  revalidatePath(`/admin/books/${bookId}`);
  redirect(`/admin/books/${bookId}?saved=1`);
}

export async function hideBookAction(formData: FormData) {
  await requireRole(["ADMIN"]);
  const bookId = String(formData.get("bookId") ?? "");

  const [activeLoans, heldCopies, activeReservations] = await Promise.all([
    prisma.loan.count({
      where: { status: "ACTIVE", copy: { bookId } },
    }),
    prisma.bookCopy.count({ where: { bookId, status: "RESERVED" } }),
    prisma.reservation.count({
      where: { bookId, status: { in: ["WAITING", "READY"] } },
    }),
  ]);

  if (activeLoans > 0 || heldCopies > 0 || activeReservations > 0) {
    const parts: string[] = [];
    if (activeLoans > 0) parts.push(`${activeLoans} eksemplar sedang dipinjam`);
    if (heldCopies > 0) parts.push(`${heldCopies} eksemplar ditahan`);
    if (activeReservations > 0) parts.push(`${activeReservations} reservasi aktif`);
    redirect(`/admin/books/${bookId}?error=${encodeURIComponent(parts.join(", "))}`);
  }

  await prisma.book.update({
    where: { id: bookId },
    data: { deletedAt: new Date() },
  });

  revalidatePath("/admin/books");
  redirect("/admin/books?hidden=1");
}

export async function restoreBookAction(formData: FormData) {
  await requireRole(["ADMIN"]);
  const bookId = String(formData.get("bookId") ?? "");
  await prisma.book.update({ where: { id: bookId }, data: { deletedAt: null } });
  revalidatePath("/admin/books");
  redirect(`/admin/books/${bookId}?restored=1`);
}

export type CopiesState = {
  error?: string;
  success?: string;
  created?: number;
  bookId?: string;
};

export async function addCopiesAction(
  _prev: CopiesState,
  formData: FormData,
): Promise<CopiesState> {
  await requireRole(["STAFF", "ADMIN"]);
  const bookId = String(formData.get("bookId") ?? "");
  const count = Number(formData.get("count") ?? 0);

  if (!Number.isInteger(count) || count < 1 || count > 50) {
    return { error: "Jumlah eksemplar harus antara 1 dan 50" };
  }

  const book = await prisma.book.findUnique({
    where: { id: bookId },
    select: { id: true, deletedAt: true },
  });

  if (!book) return { error: "Judul tidak ditemukan" };
  if (book.deletedAt) return { error: "Judul ini sedang disembunyikan" };

  const created = await prisma.bookCopy.createMany({
    data: Array.from({ length: count }, () => ({ bookId })),
  });

  revalidatePath(`/admin/books/${bookId}`);
  revalidatePath("/admin/books");

  return {
    success: `${created.count} eksemplar ditambahkan`,
    created: created.count,
    bookId,
  };
}

export async function deleteCopyAction(formData: FormData) {
  await requireRole(["STAFF", "ADMIN"]);
  const copyId = String(formData.get("copyId") ?? "");
  const bookId = String(formData.get("bookId") ?? "");

  const copy = await prisma.bookCopy.findUnique({
    where: { id: copyId },
    select: { id: true, status: true, _count: { select: { loans: true } } },
  });

  if (!copy) redirect(`/admin/books/${bookId}?error=copy-not-found`);
  if (copy._count.loans > 0 || copy.status !== "AVAILABLE") {
    redirect(
      `/admin/books/${bookId}?error=${encodeURIComponent(
        "Eksemplar yang punya riwayat atau tidak tersedia tidak bisa dihapus",
      )}`,
    );
  }

  await prisma.bookCopy.delete({ where: { id: copyId } });
  revalidatePath(`/admin/books/${bookId}`);
  redirect(`/admin/books/${bookId}?deleted=1`);
}

export async function markQrPrintedAction(formData: FormData) {
  await requireRole(["STAFF", "ADMIN"]);
  const codes = formData
    .getAll("codes")
    .map((value) => String(value))
    .filter((value) => /^BK-\d{6}$/.test(value));

  if (codes.length === 0) redirect("/admin/qr-print");

  await prisma.bookCopy.updateMany({
    where: { code: { in: codes } },
    data: { qrPrintedAt: new Date() },
  });

  revalidatePath("/admin/qr-print");
  revalidatePath("/admin/books");
  redirect(`/admin/qr-print?printed=${codes.length}`);
}

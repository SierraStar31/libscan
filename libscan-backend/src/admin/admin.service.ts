import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { fail } from "../common/errors";
import { formatCopyCode, highestCopyNumber } from "../common/copy-code";
import { hashPassword } from "../auth/password";
import { normalizeEmail, validatePassword } from "../validation";

const MAX_PRICE = 50_000_000;
const MIN_PRICE = 1_000;

function normalizeIsbn(value: string) {
  return value.replace(/[-\s]/g, "");
}

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- Books ----------

  private validateBookInput(input: {
    title?: string;
    author?: string;
    category?: string;
    price?: string | number;
    isbn?: string;
  }) {
    const title = String(input.title ?? "").trim();
    const author = String(input.author ?? "").trim();
    const category = String(input.category ?? "")
      .trim()
      .replace(/\s+/g, " ");
    const priceRaw = String(input.price ?? "").replace(/[^\d]/g, "");
    const isbnRaw = String(input.isbn ?? "").trim();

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

    return { fieldErrors, data: { title, author, category, price, isbn: isbn || null } };
  }

  async createBook(input: {
    title?: string;
    author?: string;
    category?: string;
    price?: string | number;
    isbn?: string;
    confirmDuplicate?: string;
  }) {
    const { fieldErrors, data } = this.validateBookInput(input);
    if (Object.keys(fieldErrors).length > 0) {
      fail("VALIDATION_FAILED", "Data yang dikirim tidak valid", fieldErrors);
    }

    const duplicate = await this.prisma.book.findFirst({
      where: {
        deletedAt: null,
        title: { equals: data.title },
        author: { equals: data.author },
      },
      select: { id: true },
    });

    if (duplicate && input.confirmDuplicate !== "true") {
      fail(
        "DUPLICATE_BOOK",
        "Judul dan penulis ini sudah ada. Tetap simpan?",
        { confirmDuplicate: duplicate.id },
      );
    }

    return this.prisma.book.create({ data, select: { id: true } });
  }

  async updateBook(
    bookId: string,
    input: {
      title?: string;
      author?: string;
      category?: string;
      price?: string | number;
      isbn?: string;
    },
  ) {
    const { fieldErrors, data } = this.validateBookInput(input);
    if (Object.keys(fieldErrors).length > 0) {
      fail("VALIDATION_FAILED", "Data yang dikirim tidak valid", fieldErrors);
    }

    const existing = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: { id: true },
    });
    if (!existing) fail("NOT_FOUND", "Buku tidak ditemukan");

    return this.prisma.book.update({
      where: { id: bookId },
      data,
      select: { id: true },
    });
  }

  async hideBook(bookId: string) {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: { id: true },
    });
    if (!book) fail("NOT_FOUND", "Judul tidak ditemukan");

    const [activeLoans, heldCopies, activeReservations] = await Promise.all([
      this.prisma.loan.count({ where: { status: "ACTIVE", copy: { bookId } } }),
      this.prisma.bookCopy.count({ where: { bookId, status: "RESERVED" } }),
      this.prisma.reservation.count({
        where: { bookId, status: { in: ["WAITING", "READY"] } },
      }),
    ]);

    if (activeLoans > 0 || heldCopies > 0 || activeReservations > 0) {
      const parts: string[] = [];
      if (activeLoans > 0) parts.push(`${activeLoans} eksemplar sedang dipinjam`);
      if (heldCopies > 0) parts.push(`${heldCopies} eksemplar ditahan`);
      if (activeReservations > 0) parts.push(`${activeReservations} reservasi aktif`);
      fail("BOOK_IN_USE", `Buku tidak bisa disembunyikan: ${parts.join(", ")}`);
    }

    await this.prisma.book.update({
      where: { id: bookId },
      data: { deletedAt: new Date() },
    });
    return { status: "hidden" };
  }

  async restoreBook(bookId: string) {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: { id: true, deletedAt: true },
    });
    if (!book) fail("NOT_FOUND", "Judul tidak ditemukan");
    if (!book.deletedAt) fail("BOOK_HIDDEN", "Judul ini tidak sedang disembunyikan");

    await this.prisma.book.update({
      where: { id: bookId },
      data: { deletedAt: null },
    });
    return { status: "restored" };
  }

  /** Daftar eksemplar untuk halaman cetak QR (mode unprinted/title/manual). */
  async qrCopies(params: { mode?: string; bookId?: string; codes?: string[] }) {
    const where =
      params.mode === "manual" && params.codes && params.codes.length > 0
        ? { code: { in: params.codes } }
        : params.mode === "title" && params.bookId
          ? { bookId: params.bookId }
          : {
              qrPrintedAt: null,
              ...(params.bookId ? { bookId: params.bookId } : {}),
            };

    return this.prisma.bookCopy.findMany({
      where,
      take: 100,
      orderBy: { code: "asc" },
      select: {
        id: true,
        code: true,
        status: true,
        qrPrintedAt: true,
        book: { select: { title: true, author: true } },
      },
    });
  }

  /** Detail buku untuk halaman admin (termasuk yang disembunyikan). */
  async bookDetail(bookId: string) {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: {
        id: true,
        title: true,
        author: true,
        category: true,
        isbn: true,
        price: true,
        deletedAt: true,
        copies: {
          orderBy: { code: "asc" },
          select: {
            id: true,
            code: true,
            status: true,
            qrPrintedAt: true,
            _count: { select: { loans: true } },
          },
        },
      },
    });
    if (!book) fail("NOT_FOUND", "Buku tidak ditemukan");
    return { ...book, hidden: Boolean(book.deletedAt) };
  }

  async listBooks(filter: {
    q?: string;
    category?: string;
    includeHidden?: string | boolean;
    page?: string;
    limit?: string;
  }) {
    const page = Math.max(1, Number(filter.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filter.limit) || 20));
    const includeHidden =
      filter.includeHidden === "true" || filter.includeHidden === true;

    const where = {
      ...(includeHidden ? {} : { deletedAt: null }),
      ...(filter.category ? { category: filter.category } : {}),
      ...(filter.q
        ? {
            OR: [
              { title: { contains: filter.q } },
              { author: { contains: filter.q } },
              { isbn: { contains: filter.q } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.book.findMany({
        where,
        orderBy: { title: "asc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          title: true,
          author: true,
          category: true,
          isbn: true,
          price: true,
          deletedAt: true,
          copies: { select: { status: true } },
        },
      }),
      this.prisma.book.count({ where }),
    ]);

    return {
      data: rows.map((row) => {
        const counts = { AVAILABLE: 0, BORROWED: 0, RESERVED: 0, LOST: 0 };
        for (const copy of row.copies) counts[copy.status] += 1;
        return {
          id: row.id,
          title: row.title,
          author: row.author,
          category: row.category,
          isbn: row.isbn,
          price: row.price,
          deletedAt: row.deletedAt,
          hidden: Boolean(row.deletedAt),
          total: row.copies.length,
          ...counts,
        };
      }),
      meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  async categoriesSuggest(q?: string) {
    const groups = await this.prisma.book.groupBy({
      by: ["category"],
      where: { deletedAt: null },
      _count: { _all: true },
      orderBy: { category: "asc" },
    });
    const needle = q?.trim().toLowerCase();
    return groups
      .filter((group) => !needle || group.category.toLowerCase().includes(needle))
      .map((group) => ({ category: group.category, count: group._count._all }));
  }

  // ---------- Copies ----------

  async addCopies(bookId: string, count: number) {
    if (!Number.isInteger(count) || count < 1 || count > 50) {
      fail("VALIDATION_FAILED", "Jumlah eksemplar harus antara 1 dan 50", {
        count: "Jumlah eksemplar harus antara 1 dan 50",
      });
    }

    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: { id: true, deletedAt: true },
    });
    if (!book) fail("NOT_FOUND", "Judul tidak ditemukan");
    if (book.deletedAt) fail("BOOK_HIDDEN", "Judul ini sedang disembunyikan");

    // SQLite tidak punya sequence: ambil nomor terakhir dalam transaksi, lalu
    // ulangi bila tabrakan kode (dua permintaan bersamaan) — indeks unik
    // `BookCopy.code` yang memutuskan pemenangnya (PRD-010 K-3).
    const created = await this.createCopiesWithRetry(bookId, count);

    return { created, bookId };
  }

  private async createCopiesWithRetry(bookId: string, count: number) {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        return await this.prisma.$transaction(async (tx) => {
          const existing = await tx.bookCopy.findMany({
            select: { code: true },
          });
          const last = highestCopyNumber(existing.map((row) => row.code));

          let inserted = 0;
          for (let i = 1; i <= count; i += 1) {
            await tx.bookCopy.create({
              data: { bookId, code: formatCopyCode(last + i) },
            });
            inserted += 1;
          }
          return inserted;
        });
      } catch (error) {
        const code = (error as { code?: string }).code;
        if (code !== "P2002") throw error;
      }
    }
    fail("DUPLICATE_BOOK", "Gagal membuat kode eksemplar, coba lagi");
  }

  async deleteCopy(copyId: string) {
    const copy = await this.prisma.bookCopy.findUnique({
      where: { id: copyId },
      select: { id: true, status: true, _count: { select: { loans: true } } },
    });
    if (!copy) fail("NOT_FOUND", "Eksemplar tidak ditemukan");
    if (copy._count.loans > 0 || copy.status !== "AVAILABLE") {
      fail(
        "COPY_NOT_DELETABLE",
        "Eksemplar yang punya riwayat atau tidak tersedia tidak bisa dihapus",
      );
    }

    await this.prisma.bookCopy.delete({ where: { id: copyId } });
    return { status: "deleted" };
  }

  async markQrPrinted(codes: string[]) {
    const valid = codes.filter((code) => /^BK-\d{6}$/.test(code));
    if (valid.length === 0) {
      fail("VALIDATION_FAILED", "Tidak ada kode eksemplar yang valid");
    }

    const updated = await this.prisma.bookCopy.updateMany({
      where: { code: { in: valid } },
      data: { qrPrintedAt: new Date() },
    });
    return { printed: updated.count };
  }

  async unprintedCopies() {
    return this.prisma.bookCopy.findMany({
      where: { qrPrintedAt: null },
      orderBy: { code: "asc" },
      take: 200,
      select: {
        code: true,
        status: true,
        book: { select: { title: true, author: true } },
      },
    });
  }

  // ---------- Users ----------

  async createStaff(input: {
    name?: string;
    email?: string;
    password?: string;
    role?: string;
  }) {
    const name = String(input.name ?? "").trim();
    const email = normalizeEmail(String(input.email ?? ""));
    const password = String(input.password ?? "");
    const role = String(input.role ?? "");

    const fieldErrors: Record<string, string> = {};
    if (!name) fieldErrors.name = "Nama wajib diisi";
    if (!email) fieldErrors.email = "Email wajib diisi";
    else if (!email.includes("@")) fieldErrors.email = "Format email tidak valid";
    const passwordError = validatePassword(password);
    if (passwordError) fieldErrors.password = passwordError;
    if (role !== "STAFF" && role !== "ADMIN") {
      fieldErrors.role = "Peran harus Petugas atau Admin";
    }

    if (Object.keys(fieldErrors).length > 0) {
      fail("VALIDATION_FAILED", "Data yang dikirim tidak valid", fieldErrors);
    }

    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      fail("VALIDATION_FAILED", "Email sudah dipakai akun lain", {
        email: "Email sudah dipakai akun lain",
      });
    }

    await this.prisma.user.create({
      data: {
        name,
        email,
        password: await hashPassword(password),
        role: role === "ADMIN" ? "ADMIN" : "STAFF",
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
      },
    });

    return {
      success:
        "Akun dibuat. Berikan email dan password awal kepada yang bersangkutan; minta ia memakai Lupa password untuk menetapkan password sendiri.",
    };
  }

  private async otherActiveAdmins(targetId: string) {
    return this.prisma.user.count({
      where: { role: "ADMIN", status: "ACTIVE", id: { not: targetId } },
    });
  }

  async changeRole(adminId: string, userId: string, role: string) {
    if (role !== "MEMBER" && role !== "STAFF" && role !== "ADMIN") {
      fail("VALIDATION_FAILED", "Peran tidak dikenal");
    }
    if (userId === adminId) {
      fail("CANNOT_CHANGE_SELF", "Admin tidak dapat mengubah peran dirinya sendiri");
    }

    const target = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, status: true },
    });
    if (!target) fail("NOT_FOUND", "Akun tidak ditemukan");

    if (
      target.role === "ADMIN" &&
      target.status === "ACTIVE" &&
      role !== "ADMIN" &&
      (await this.otherActiveAdmins(target.id)) === 0
    ) {
      fail("LAST_ADMIN", "Harus ada minimal satu admin aktif");
    }

    await this.prisma.user.update({ where: { id: userId }, data: { role } });
    return { success: "Peran diperbarui" };
  }

  async setStatus(adminId: string, userId: string, status: string) {
    if (userId === adminId) {
      fail("CANNOT_CHANGE_SELF", "Admin tidak dapat mengubah status dirinya sendiri");
    }
    if (status !== "ACTIVE" && status !== "INACTIVE") {
      fail("VALIDATION_FAILED", "Status tidak dikenal");
    }

    const target = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, status: true, emailVerifiedAt: true },
    });
    if (!target) fail("NOT_FOUND", "Akun tidak ditemukan");

    if (target.status === "PENDING" && status === "ACTIVE") {
      fail("VALIDATION_FAILED", "Akun PENDING hanya aktif lewat link verifikasi email");
    }
    if (target.role === "MEMBER" && status === "ACTIVE" && !target.emailVerifiedAt) {
      fail("VALIDATION_FAILED", "Anggota belum memverifikasi email");
    }
    if (
      target.role === "ADMIN" &&
      target.status === "ACTIVE" &&
      status === "INACTIVE" &&
      (await this.otherActiveAdmins(target.id)) === 0
    ) {
      fail("LAST_ADMIN", "Harus ada minimal satu admin aktif");
    }

    await this.prisma.user.update({ where: { id: userId }, data: { status } });
    return { success: "Status diperbarui" };
  }

  /** Cari satu anggota + total denda belum lunas (dipakai halaman Kelola Denda). */
  async searchMemberFine(q: string) {
    const member = await this.prisma.user.findFirst({
      where: {
        OR: [{ nim: { startsWith: q } }, { name: { contains: q } }],
      },
      select: { id: true, name: true, nim: true },
    });
    if (!member) return null;

    const unpaid = await this.prisma.fine.aggregate({
      where: { paid: false, loan: { userId: member.id } },
      _sum: { amount: true },
      _count: { _all: true },
    });

    return {
      member,
      unpaidTotal: unpaid._sum.amount ?? 0,
      unpaidCount: unpaid._count._all,
    };
  }

  async listUsers(filter: { q?: string; role?: string; status?: string; page?: string; limit?: string }) {
    const page = Math.max(1, Number(filter.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filter.limit) || 20));

    const where = {
      ...(filter.role ? { role: filter.role as "MEMBER" | "STAFF" | "ADMIN" } : {}),
      ...(filter.status
        ? { status: filter.status as "PENDING" | "ACTIVE" | "INACTIVE" }
        : {}),
      ...(filter.q
        ? {
            OR: [
              { name: { contains: filter.q } },
              { nim: { startsWith: filter.q } },
              { email: { contains: filter.q } },
            ],
          }
        : {}),
    };

    const [rows, total, activeAdminCount] = await Promise.all([
      this.prisma.user.findMany({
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
          emailVerifiedAt: true,
        },
      }),
      this.prisma.user.count({ where }),
      this.prisma.user.count({ where: { role: "ADMIN", status: "ACTIVE" } }),
    ]);

    return {
      data: rows,
      meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      activeAdminCount,
    };
  }
}

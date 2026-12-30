import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import { formatCopyCode } from "../src/common/copy-code";

const url = process.env.DATABASE_URL;

if (!url) {
  throw new Error('DATABASE_URL belum diatur. Isi .env dengan DATABASE_URL="file:../documents/be-library/dev.db".');
}

const prisma = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });

const DAY = 24 * 60 * 60 * 1000;
const now = new Date();

function daysAgo(days: number, hour = 9) {
  const date = new Date(now.getTime() - days * DAY);
  date.setHours(hour, 0, 0, 0);
  return date;
}

function daysFromNow(days: number, hour = 23) {
  const date = new Date(now.getTime() + days * DAY);
  date.setHours(hour, 59, 59, 0);
  return date;
}

const BOOKS = [
  { title: "Basis Data Lanjut", author: "A. Pratama", category: "Teknologi Informasi", price: 85000, isbn: "978-602-0000-00-0", copies: 4 },
  { title: "Algoritma dan Struktur Data", author: "Rinaldi Munir", category: "Teknologi Informasi", price: 120000, isbn: "978-602-1514-11-7", copies: 6 },
  { title: "Pemrograman Web Modern", author: "Siti Nurhaliza", category: "Teknologi Informasi", price: 98000, isbn: "978-623-0000-11-2", copies: 5 },
  { title: "Jaringan Komputer", author: "Andrew S. Tanenbaum", category: "Teknologi Informasi", price: 210000, isbn: "978-013-212695-3", copies: 3 },
  { title: "Kecerdasan Buatan: Teori dan Praktik", author: "Budi Hartono", category: "Teknologi Informasi", price: 145000, isbn: "978-602-0000-22-9", copies: 4 },
  { title: "Keamanan Informasi", author: "William Stallings", category: "Teknologi Informasi", price: 195000, isbn: "978-013-377392-7", copies: 3 },
  { title: "Pengantar Ilmu Ekonomi", author: "Sadono Sukirno", category: "Ekonomi & Bisnis", price: 135000, isbn: "978-979-769-000-1", copies: 5 },
  { title: "Manajemen Keuangan Perusahaan", author: "Brigham dan Houston", category: "Ekonomi & Bisnis", price: 175000, isbn: "978-979-061-000-6", copies: 4 },
  { title: "Akuntansi Dasar", author: "Warsono", category: "Ekonomi & Bisnis", price: 110000, isbn: "978-602-0000-33-5", copies: 6 },
  { title: "Kewirausahaan Digital", author: "Dewi Kartika", category: "Ekonomi & Bisnis", price: 92000, isbn: "978-602-0000-44-2", copies: 3 },
  { title: "Hukum Tata Negara Indonesia", author: "Jimly Asshiddiqie", category: "Hukum", price: 160000, isbn: "978-979-007-000-8", copies: 4 },
  { title: "Hukum Pidana dan Kriminologi", author: "Topo Santoso", category: "Hukum", price: 150000, isbn: "978-602-0000-55-8", copies: 3 },
  { title: "Psikologi Perkembangan", author: "Elizabeth B. Hurlock", category: "Psikologi", price: 140000, isbn: "978-979-033-000-3", copies: 4 },
  { title: "Psikologi Sosial", author: "David G. Myers", category: "Psikologi", price: 185000, isbn: "978-602-0000-66-4", copies: 3 },
  { title: "Laskar Pelangi", author: "Andrea Hirata", category: "Sastra", price: 75000, isbn: "978-979-3062-79-2", copies: 8 },
  { title: "Bumi Manusia", author: "Pramoedya Ananta Toer", category: "Sastra", price: 95000, isbn: "978-979-97312-3-3", copies: 6 },
  { title: "Hujan Bulan Juni", author: "Sapardi Djoko Damono", category: "Sastra", price: 68000, isbn: "978-602-0303-33-9", copies: 4 },
  { title: "Fisika Dasar", author: "Halliday dan Resnick", category: "Sains", price: 220000, isbn: "978-047-046974-8", copies: 5 },
  { title: "Kimia Organik", author: "Paula Yurkanis Bruice", category: "Sains", price: 235000, isbn: "978-013-404228-2", copies: 3 },
  { title: "Biologi Sel", author: "Alberts", category: "Sains", price: 250000, isbn: "978-081-534328-7", copies: 3 },
  { title: "Matematika Diskrit", author: "Kenneth H. Rosen", category: "Sains", price: 205000, isbn: "978-007-338309-7", copies: 4 },
  { title: "Filsafat Ilmu", author: "Jujun S. Suriasumantri", category: "Agama & Filsafat", price: 88000, isbn: "978-979-428-000-5", copies: 4 },
  { title: "Sejarah Indonesia Modern", author: "M.C. Ricklefs", category: "Sejarah", price: 155000, isbn: "978-979-461-000-9", copies: 3 },
  { title: "Metodologi Penelitian Kualitatif", author: "Sugiyono", category: "Metodologi", price: 105000, isbn: "978-602-0000-77-1", copies: 7 },
];

async function main() {
  console.log("Menghapus data lama...");
  await prisma.fine.deleteMany();
  await prisma.loan.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.bookCopy.deleteMany();
  await prisma.book.deleteMany();
  await prisma.verificationToken.deleteMany();
  await prisma.user.deleteMany();

  const [adminPassword, staffPassword, memberPassword] = await Promise.all([
    bcrypt.hash(process.env.SEED_ADMIN_PASSWORD ?? "admin12345", 10),
    bcrypt.hash("petugas12345", 10),
    bcrypt.hash("mahasiswa12345", 10),
  ]);

  console.log("Membuat akun...");
  const admin = await prisma.user.create({
    data: {
      email: process.env.SEED_ADMIN_EMAIL ?? "admin@perpustakaan.example.ac.id",
      name: process.env.SEED_ADMIN_NAME ?? "Sari Wulandari",
      password: adminPassword,
      role: "ADMIN",
      status: "ACTIVE",
      emailVerifiedAt: daysAgo(120),
    },
  });

  const staffBudi = await prisma.user.create({
    data: {
      email: "budi@perpustakaan.example.ac.id",
      name: "Budi Santoso",
      password: staffPassword,
      role: "STAFF",
      status: "ACTIVE",
      emailVerifiedAt: daysAgo(110),
    },
  });

  await prisma.user.create({
    data: {
      email: "nur@perpustakaan.example.ac.id",
      name: "Nur Aisyah",
      password: staffPassword,
      role: "STAFF",
      status: "ACTIVE",
      emailVerifiedAt: daysAgo(100),
    },
  });

  const memberData = [
    { nim: "2412005", name: "Rina Aulia", status: "ACTIVE" as const },
    { nim: "2412001", name: "Fajar Nugroho", status: "ACTIVE" as const },
    { nim: "2412002", name: "Dewi Kartika", status: "ACTIVE" as const },
    { nim: "2412003", name: "Andi Pratama", status: "ACTIVE" as const },
    { nim: "2412004", name: "Siti Rahmawati", status: "ACTIVE" as const },
    { nim: "2412006", name: "Yoga Saputra", status: "PENDING" as const },
  ];

  const members: Record<string, string> = {};
  for (const member of memberData) {
    const created = await prisma.user.create({
      data: {
        nim: member.nim,
        email: `${member.nim}@students.universitasmulia.ac.id`,
        name: member.name,
        password: memberPassword,
        role: "MEMBER",
        status: member.status,
        emailVerifiedAt: member.status === "ACTIVE" ? daysAgo(60) : null,
      },
    });
    members[member.nim] = created.id;
  }

  console.log("Membuat koleksi buku...");
  const books: Record<string, { id: string; price: number; copyIds: string[] }> = {};
  let copyCounter = 0;
  for (const book of BOOKS) {
    const created = await prisma.book.create({
      data: {
        title: book.title,
        author: book.author,
        category: book.category,
        isbn: book.isbn,
        price: book.price,
        createdAt: daysAgo(90),
        copies: {
          create: Array.from({ length: book.copies }, () => ({
            code: formatCopyCode(++copyCounter),
          })),
        },
      },
      include: { copies: true },
    });
    books[book.title] = {
      id: created.id,
      price: created.price,
      copyIds: created.copies.map((copy) => copy.id),
    };
  }

  console.log("Membuat pinjaman...");
  const activeLoan = async (nim: string, title: string, copyIndex: number, borrowedDaysAgo: number) => {
    const book = books[title];
    const copyId = book.copyIds[copyIndex];
    await prisma.bookCopy.update({ where: { id: copyId }, data: { status: "BORROWED" } });
    return prisma.loan.create({
      data: {
        userId: members[nim],
        copyId,
        status: "ACTIVE",
        borrowedAt: daysAgo(borrowedDaysAgo),
        dueDate: daysFromNow(7 - borrowedDaysAgo),
      },
    });
  };

  await activeLoan("2412001", "Basis Data Lanjut", 0, 12);
  await activeLoan("2412001", "Jaringan Komputer", 0, 9);
  await activeLoan("2412002", "Algoritma dan Struktur Data", 0, 3);
  await activeLoan("2412002", "Metodologi Penelitian Kualitatif", 0, 1);
  await activeLoan("2412003", "Laskar Pelangi", 0, 5);
  await activeLoan("2412005", "Psikologi Perkembangan", 0, 2);

  const returnedLoan = async (
    nim: string,
    title: string,
    copyIndex: number,
    borrowedDaysAgo: number,
    returnedDaysAgo: number,
    fine?: { type: "LATE" | "LOST"; amount: number; paid: boolean },
  ) => {
    const book = books[title];
    const copyId = book.copyIds[copyIndex];
    const loan = await prisma.loan.create({
      data: {
        userId: members[nim],
        copyId,
        status: fine?.type === "LOST" ? "LOST" : "RETURNED",
        borrowedAt: daysAgo(borrowedDaysAgo),
        dueDate: daysFromNow(7 - borrowedDaysAgo),
        returnedAt: fine?.type === "LOST" ? null : daysAgo(returnedDaysAgo),
        returnedById: fine?.type === "LOST" ? null : staffBudi.id,
        lostAt: fine?.type === "LOST" ? daysAgo(returnedDaysAgo) : null,
        lostById: fine?.type === "LOST" ? staffBudi.id : null,
      },
    });

    if (fine?.type === "LOST") {
      await prisma.bookCopy.update({ where: { id: copyId }, data: { status: "LOST" } });
    }

    if (fine) {
      await prisma.fine.create({
        data: {
          loanId: loan.id,
          type: fine.type,
          amount: fine.amount,
          paid: fine.paid,
          paidAt: fine.paid ? daysAgo(2) : null,
          paidById: fine.paid ? staffBudi.id : null,
          note: fine.type === "LOST" ? "Dilaporkan hilang di angkutan umum" : null,
        },
      });
    }
    return loan;
  };

  await returnedLoan("2412005", "Bumi Manusia", 0, 20, 9, { type: "LATE", amount: 4000, paid: false });
  await returnedLoan("2412005", "Fisika Dasar", 0, 30, 23);
  await returnedLoan("2412003", "Hujan Bulan Juni", 0, 18, 12, { type: "LATE", amount: 2000, paid: true });
  await returnedLoan("2412002", "Pengantar Ilmu Ekonomi", 0, 25, 20);
  await returnedLoan("2412004", "Kimia Organik", 0, 40, 33, { type: "LOST", amount: 235000, paid: false });
  await returnedLoan("2412003", "Sejarah Indonesia Modern", 0, 50, 45);
  await returnedLoan("2412001", "Matematika Diskrit", 0, 60, 55);

  console.log("Membuat reservasi...");
  const readyBook = books["Kecerdasan Buatan: Teori dan Praktik"];
  const readyCopyId = readyBook.copyIds[0];
  await prisma.bookCopy.update({ where: { id: readyCopyId }, data: { status: "RESERVED" } });
  await prisma.loan.create({
    data: {
      userId: members["2412002"],
      copyId: readyCopyId,
      status: "RETURNED",
      borrowedAt: daysAgo(10),
      dueDate: daysAgo(3),
      returnedAt: daysAgo(1),
      returnedById: staffBudi.id,
    },
  });
  await prisma.reservation.create({
    data: {
      userId: members["2412005"],
      bookId: readyBook.id,
      copyId: readyCopyId,
      status: "READY",
      createdAt: daysAgo(6),
      readyAt: daysAgo(1),
      expiresAt: daysFromNow(1, 23),
    },
  });

  const waitingOne = books["Keamanan Informasi"];
  await prisma.reservation.create({
    data: {
      userId: members["2412001"],
      bookId: waitingOne.id,
      status: "WAITING",
      createdAt: daysAgo(4),
    },
  });
  await prisma.reservation.create({
    data: {
      userId: members["2412003"],
      bookId: waitingOne.id,
      status: "WAITING",
      createdAt: daysAgo(2),
    },
  });

  const waitingTwo = books["Psikologi Sosial"];
  await prisma.reservation.create({
    data: {
      userId: members["2412002"],
      bookId: waitingTwo.id,
      status: "WAITING",
      createdAt: daysAgo(3),
    },
  });

  await prisma.reservation.create({
    data: {
      userId: members["2412004"],
      bookId: books["Laskar Pelangi"].id,
      status: "FULFILLED",
      createdAt: daysAgo(20),
      readyAt: daysAgo(18),
      expiresAt: daysAgo(16),
    },
  });

  const counts = {
    pengguna: await prisma.user.count(),
    judul: await prisma.book.count(),
    eksemplar: await prisma.bookCopy.count(),
    pinjaman: await prisma.loan.count(),
    denda: await prisma.fine.count(),
    reservasi: await prisma.reservation.count(),
  };
  console.log("Seed selesai:", counts);
  console.log(`Admin: ${admin.email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

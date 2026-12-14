import Link from "next/link";
import { buttonStyles } from "@/components/ui/button";

const steps = [
  {
    title: "Ambil buku dari rak",
    body: "Cari judul di katalog, lalu ambil eksemplar fisiknya.",
  },
  {
    title: "Pindai QR di buku",
    body: "Buka halaman Pindai, arahkan kamera HP ke stiker QR pada sampul atau punggung buku.",
  },
  {
    title: "Periksa lalu tekan Pinjam",
    body: "Pratinjau menampilkan judul dan jatuh tempo. Pinjaman baru tercatat setelah kamu menekan Pinjam.",
  },
  {
    title: "Kembalikan ke petugas",
    body: "Petugas memindai QR buku untuk mengonfirmasi pengembalian. Denda dihitung otomatis bila terlambat.",
  },
];

export default function LandingPage() {
  return (
    <>
      <section className="shell-dark border-b border-brand-900 bg-brand-800">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-14 lg:py-20">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-brand-200">
              Perpustakaan Universitas Mulia
            </p>
            <h1 className="mt-4 font-serif text-4xl leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Pinjam buku tanpa antre di meja petugas.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-brand-100 sm:text-lg">
              LibScan menghubungkan buku fisik dengan katalog digital. Pindai QR di
              buku dengan HP, pinjam sendiri, dan biarkan sistem mencatat jatuh
              tempo serta denda.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/books" className={buttonStyles("inverse", "lg")}>
                Cari buku
              </Link>
              <Link href="/login" className={buttonStyles("onDark", "lg")}>
                Masuk
              </Link>
            </div>
            <p className="mt-4 text-sm text-brand-200">
              Belum punya akun?{" "}
              <Link
                href="/register"
                className="font-medium text-white underline underline-offset-4 hover:text-brand-100"
              >
                Daftar dengan email kampus
              </Link>
            </p>
          </div>

          <div id="aturan" className="scroll-mt-24">
            <div className="rounded-card border border-line bg-paper p-1.5">
              <div className="rounded-[10px] border border-brand-700/25 px-5 py-5">
                <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-line pb-3">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                    Kartu aturan pinjam
                  </p>
                  <p className="font-mono text-[11px] text-muted">LibScan</p>
                </div>
                <dl className="mt-4 space-y-3.5">
                  {[
                    { label: "Lama pinjam", value: "7 hari" },
                    { label: "Batas pinjaman aktif", value: "3 buku" },
                    { label: "Perpanjangan", value: "1 kali" },
                    { label: "Denda keterlambatan", value: "Rp1.000 / hari" },
                    { label: "Masa tahan reservasi", value: "2 hari" },
                  ].map((rule) => (
                    <div
                      key={rule.label}
                      className="flex items-baseline justify-between gap-4"
                    >
                      <dt className="text-sm text-ink-soft">{rule.label}</dt>
                      <dd className="font-mono text-sm font-medium text-ink">
                        {rule.value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-4 border-t border-dashed border-line pt-3 text-xs leading-relaxed text-muted">
                  Jatuh tempo pukul 23.59 waktu kampus. Denda buku hilang sebesar
                  harga buku.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="cara-kerja"
        className="scroll-mt-20 border-y border-line bg-surface"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="max-w-2xl">
            <h2 className="font-serif text-3xl tracking-tight text-ink">
              Cara meminjam
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Empat langkah dari rak sampai buku kembali. Pemindaian saja tidak
              mencatat apa pun, pinjaman baru tersimpan setelah kamu menekan
              Pinjam.
            </p>
          </div>

          <ol className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.title} className="border-t-2 border-brand-700/20 pt-4">
                <span className="font-mono text-xs text-brand-700">
                  Langkah {index + 1}
                </span>
                <h3 className="mt-2 text-base font-semibold text-ink">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-line bg-brand-50">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-ink">
              Mulai dari katalog, atau masuk ke akunmu
            </h2>
            <p className="mt-1.5 text-sm text-ink-soft">
              Katalog terbuka untuk umum. Peminjaman butuh akun aktif.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/books" className={buttonStyles("primary", "lg")}>
              Lihat katalog
            </Link>
            <Link href="/login" className={buttonStyles("secondary", "lg")}>
              Masuk
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

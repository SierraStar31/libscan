import { BrandMark } from "@/components/shell/brand-mark";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <header className="shell-dark border-b border-white/15 bg-brand-800">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
          <BrandMark size="md" onDark />
        </div>
      </header>
      <main
        id="konten"
        className="flex flex-1 items-start justify-center px-4 py-10 sm:items-center sm:px-6"
      >
        <div className="w-full max-w-md">{children}</div>
      </main>
      <footer className="px-4 py-6 text-center text-xs text-muted sm:px-6">
        LibScan, Perpustakaan Universitas Mulia
      </footer>
    </div>
  );
}

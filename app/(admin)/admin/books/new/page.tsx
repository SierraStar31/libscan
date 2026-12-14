import type { Metadata } from "next";
import Link from "next/link";
import { BookForm } from "@/components/domain/book-form";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icons";
import { listCategoriesAdmin } from "@/lib/queries/admin";

export const instant = false;

export const metadata: Metadata = {
  title: "Tambah judul",
};

export default async function NewBookPage() {
  const categories = await listCategoriesAdmin();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link
        href="/admin/books"
        className="inline-flex items-center gap-2 text-sm text-muted hover:text-brand-700"
      >
        <Icon name="arrowLeft" className="size-4" />
        Kembali ke koleksi
      </Link>

      <Card>
        <CardHeader
          title="Tambah judul"
          description="Eksemplar fisik ditambahkan setelah judul tersimpan."
        />
        <CardBody>
          <BookForm
            mode="create"
            categories={categories.map((item) => item.category)}
          />
        </CardBody>
      </Card>
    </div>
  );
}

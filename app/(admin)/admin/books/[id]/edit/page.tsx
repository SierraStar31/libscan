import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookForm } from "@/components/domain/book-form";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { getAdminBookDetail, listCategoriesAdmin } from "@/lib/queries/admin";

export const instant = false;

export const metadata: Metadata = {
  title: "Ubah judul",
};

export default async function EditBookPage({
  params,
}: PageProps<"/admin/books/[id]/edit">) {
  const { id } = await params;
  const [book, categories] = await Promise.all([
    getAdminBookDetail(id),
    listCategoriesAdmin(),
  ]);

  if (!book) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader title="Ubah judul" description={book.title} />
        <CardBody>
          <BookForm
            mode="edit"
            book={{
              id: book.id,
              title: book.title,
              author: book.author,
              category: book.category,
              price: book.price,
              isbn: book.isbn,
            }}
            categories={categories.map((item) => item.category)}
          />
        </CardBody>
      </Card>
    </div>
  );
}

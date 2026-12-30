"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { bookSchema, type BookValues } from "@/lib/schemas/book";
import { http, toApiError } from "@/lib/http";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { describedBy, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatRupiah } from "@/lib/format";

type BookDefaults = {
  id?: string;
  title?: string;
  author?: string;
  category?: string;
  price?: number;
  isbn?: string | null;
};

export function BookForm({
  mode,
  book,
  categories,
}: {
  mode: "create" | "edit";
  book?: BookDefaults;
  categories: string[];
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BookValues>({
    resolver: zodResolver(bookSchema),
    defaultValues: {
      title: book?.title ?? "",
      author: book?.author ?? "",
      category: book?.category ?? "",
      price: book?.price ? String(book.price) : "",
      isbn: book?.isbn ?? "",
    },
  });

  const priceNumber = Number(String(watch("price") ?? "").replace(/\D/g, "")) || 0;

  async function save(values: BookValues, confirmDuplicate: boolean) {
    setFormError(null);
    try {
      const payload = {
        ...values,
        price: Number(values.price),
        confirmDuplicate: confirmDuplicate ? "true" : "false",
      };
      const response =
        mode === "create"
          ? await http.post<{ id: string }>("/admin/books", payload)
          : await http.patch<{ id: string }>(`/admin/books/${book?.id}`, payload);

      const id = mode === "create" ? response.data.id : book?.id;
      router.push(`/admin/books/${id}`);
      router.refresh();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.errors) {
        for (const [field, message] of Object.entries(apiError.errors)) {
          if (field === "title" || field === "author" || field === "category" || field === "price" || field === "isbn") {
            setError(field, { message });
          }
        }
        if (apiError.errors.confirmDuplicate) {
          setDuplicate(true);
        }
      }
      setFormError(apiError.message);
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    await save(values, duplicate);
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {formError ? (
        <Alert tone="warning" title={formError}>
          {duplicate ? (
            <Button variant="secondary" size="sm" onClick={() => setDuplicate(true)}>
              Tetap simpan
            </Button>
          ) : null}
        </Alert>
      ) : null}

      <Field id="title" label="Judul" error={errors.title?.message}>
        <Input
          id="title"
          maxLength={200}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={describedBy("title", undefined, errors.title?.message)}
          {...register("title")}
        />
      </Field>

      <Field id="author" label="Penulis" error={errors.author?.message}>
        <Input
          id="author"
          maxLength={150}
          aria-invalid={errors.author ? true : undefined}
          aria-describedby={describedBy("author", undefined, errors.author?.message)}
          {...register("author")}
        />
      </Field>

      <Field
        id="category"
        label="Kategori"
        hint="Pilih yang sudah ada atau ketik kategori baru"
        error={errors.category?.message}
      >
        <Input
          id="category"
          list="category-options"
          maxLength={60}
          aria-invalid={errors.category ? true : undefined}
          aria-describedby={describedBy(
            "category",
            "Pilih yang sudah ada atau ketik kategori baru",
            errors.category?.message,
          )}
          {...register("category")}
        />
        <datalist id="category-options">
          {categories.map((category) => (
            <option key={category} value={category} />
          ))}
        </datalist>
      </Field>

      <Field
        id="price"
        label="Harga buku"
        hint={
          priceNumber > 0
            ? `Dipakai sebagai denda buku hilang: ${formatRupiah(priceNumber)}`
            : "Dipakai sebagai denda buku hilang"
        }
        error={errors.price?.message}
      >
        <Input
          id="price"
          inputMode="numeric"
          placeholder="85000"
          aria-invalid={errors.price ? true : undefined}
          aria-describedby={describedBy("price", "hint", errors.price?.message)}
          {...register("price")}
        />
      </Field>

      <Field
        id="isbn"
        label="ISBN (opsional)"
        hint="10 atau 13 digit, tanda hubung diabaikan"
        error={errors.isbn?.message}
      >
        <Input
          id="isbn"
          placeholder="978-602-0000-00-0"
          aria-invalid={errors.isbn ? true : undefined}
          aria-describedby={describedBy("isbn", "hint", errors.isbn?.message)}
          {...register("isbn")}
        />
      </Field>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting
          ? "Menyimpan..."
          : mode === "create"
            ? "Simpan judul"
            : "Simpan perubahan"}
      </Button>
    </form>
  );
}

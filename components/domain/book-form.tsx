"use client";

import { useActionState, useRef, useState } from "react";
import {
  createBookAction,
  updateBookAction,
  type BookFormState,
} from "@/lib/actions/books";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { describedBy, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatRupiah } from "@/lib/format";

type BookValues = {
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
  book?: BookValues;
  categories: string[];
}) {
  const action = mode === "create" ? createBookAction : updateBookAction;
  const [state, formAction, pending] = useActionState<BookFormState, FormData>(
    action,
    {},
  );
  const [price, setPrice] = useState(book?.price ? String(book.price) : "");
  const [confirmDuplicate, setConfirmDuplicate] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const priceNumber = Number(price.replace(/\D/g, ""));

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      {book?.id ? <input type="hidden" name="bookId" value={book.id} /> : null}
      <input
        type="hidden"
        name="confirmDuplicate"
        value={confirmDuplicate ? "true" : "false"}
      />

      {state.error ? (
        <Alert tone="warning" title={state.error}>
          {state.fieldErrors?.confirmDuplicate ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setConfirmDuplicate(true);
                requestAnimationFrame(() => formRef.current?.requestSubmit());
              }}
            >
              Tetap simpan
            </Button>
          ) : null}
        </Alert>
      ) : null}

      <Field id="title" label="Judul" error={state.fieldErrors?.title}>
        <Input
          id="title"
          name="title"
          defaultValue={book?.title}
          maxLength={200}
          aria-invalid={state.fieldErrors?.title ? true : undefined}
          aria-describedby={describedBy("title", undefined, state.fieldErrors?.title)}
          required
        />
      </Field>

      <Field id="author" label="Penulis" error={state.fieldErrors?.author}>
        <Input
          id="author"
          name="author"
          defaultValue={book?.author}
          maxLength={150}
          aria-invalid={state.fieldErrors?.author ? true : undefined}
          aria-describedby={describedBy("author", undefined, state.fieldErrors?.author)}
          required
        />
      </Field>

      <Field
        id="category"
        label="Kategori"
        hint="Pilih yang sudah ada atau ketik kategori baru"
        error={state.fieldErrors?.category}
      >
        <Input
          id="category"
          name="category"
          defaultValue={book?.category}
          list="category-options"
          maxLength={60}
          aria-invalid={state.fieldErrors?.category ? true : undefined}
          aria-describedby={describedBy(
            "category",
            "Pilih yang sudah ada atau ketik kategori baru",
            state.fieldErrors?.category,
          )}
          required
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
        error={state.fieldErrors?.price}
      >
        <Input
          id="price"
          name="price"
          value={price}
          inputMode="numeric"
          onChange={(event) => setPrice(event.target.value.replace(/\D/g, ""))}
          placeholder="85000"
          aria-invalid={state.fieldErrors?.price ? true : undefined}
          aria-describedby={describedBy("price", "hint", state.fieldErrors?.price)}
          required
        />
      </Field>

      <Field
        id="isbn"
        label="ISBN (opsional)"
        hint="10 atau 13 digit, tanda hubung diabaikan"
        error={state.fieldErrors?.isbn}
      >
        <Input
          id="isbn"
          name="isbn"
          defaultValue={book?.isbn ?? ""}
          placeholder="978-602-0000-00-0"
          aria-invalid={state.fieldErrors?.isbn ? true : undefined}
          aria-describedby={describedBy("isbn", "hint", state.fieldErrors?.isbn)}
        />
      </Field>

      <Button type="submit" disabled={pending}>
        {pending ? "Menyimpan..." : mode === "create" ? "Simpan judul" : "Simpan perubahan"}
      </Button>
    </form>
  );
}

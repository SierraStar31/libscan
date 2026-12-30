import { Controller, Get, Param, Query } from "@nestjs/common";
import { BooksService } from "./books.service";
import { ListBooksDto } from "./dto/list-books.dto";

@Controller("books")
export class BooksController {
  constructor(private readonly books: BooksService) {}

  @Get()
  list(@Query() query: ListBooksDto) {
    return this.books.list(query);
  }

  // Harus didaftarkan sebelum `:id`.
  @Get("categories")
  categories() {
    return this.books.categories();
  }

  @Get(":id")
  detail(@Param("id") id: string) {
    return this.books.detail(id);
  }
}

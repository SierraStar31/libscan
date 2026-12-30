import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { Type } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsNumber, IsOptional, IsString } from "class-validator";
import { AdminService } from "./admin.service";
import { JwtAuthGuard, type SessionUser } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { CurrentUser } from "../auth/current-user.decorator";

class BookDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  author?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  price?: string;

  @IsOptional()
  @IsString()
  isbn?: string;

  @IsOptional()
  @IsString()
  confirmDuplicate?: string;
}

class AddCopiesDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: "Jumlah eksemplar harus berupa angka" })
  count?: number;
}

class CreateStaffDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  password?: string;

  @IsOptional()
  @IsString()
  role?: string;
}

class RoleDto {
  @IsString()
  role!: string;
}

class StatusDto {
  @IsString()
  status!: string;
}

class MarkPrintedDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  codes!: string[];
}

@Controller("admin")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("STAFF", "ADMIN")
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  // ---------- books ----------

  @Get("books/categories/suggest")
  categoriesSuggest(@Query("q") q?: string) {
    return this.admin.categoriesSuggest(q);
  }

  @Get("books")
  listBooks(
    @Query("q") q?: string,
    @Query("category") category?: string,
    @Query("includeHidden") includeHidden?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.admin.listBooks({ q, category, includeHidden, page, limit });
  }

  @Get("books/:id")
  bookDetail(@Param("id") id: string) {
    return this.admin.bookDetail(id);
  }

  @Post("books")
  createBook(@Body() body: BookDto) {
    return this.admin.createBook(body);
  }

  @Patch("books/:id")
  updateBook(@Param("id") id: string, @Body() body: BookDto) {
    return this.admin.updateBook(id, body);
  }

  @Post("books/:id/hide")
  @HttpCode(200)
  @Roles("ADMIN")
  hideBook(@Param("id") id: string) {
    return this.admin.hideBook(id);
  }

  @Post("books/:id/restore")
  @HttpCode(200)
  @Roles("ADMIN")
  restoreBook(@Param("id") id: string) {
    return this.admin.restoreBook(id);
  }

  // ---------- copies ----------

  @Post("books/:id/copies")
  addCopies(@Param("id") id: string, @Body() body: AddCopiesDto) {
    return this.admin.addCopies(id, Number(body.count));
  }

  @Delete("copies/:id")
  @HttpCode(200)
  deleteCopy(@Param("id") id: string) {
    return this.admin.deleteCopy(id);
  }

  @Get("copies")
  @Roles("STAFF", "ADMIN")
  qrCopies(
    @Query("mode") mode?: string,
    @Query("bookId") bookId?: string,
    @Query("codes") codesRaw?: string,
  ) {
    const codes = codesRaw ? codesRaw.split(",").filter(Boolean) : [];
    return this.admin.qrCopies({ mode, bookId, codes });
  }

  @Get("copies/unprinted")
  unprintedCopies() {
    return this.admin.unprintedCopies();
  }

  @Post("copies/mark-printed")
  @HttpCode(200)
  markPrinted(@Body() body: MarkPrintedDto) {
    return this.admin.markQrPrinted(Array.isArray(body.codes) ? body.codes : []);
  }

  // ---------- users ----------

  @Get("users/fine-lookup")
  @Roles("STAFF", "ADMIN")
  searchMemberFine(@Query("q") q?: string) {
    return this.admin.searchMemberFine(q ?? "");
  }

  @Get("users")
  @Roles("ADMIN")
  listUsers(
    @Query("q") q?: string,
    @Query("role") role?: string,
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.admin.listUsers({ q, role, status, page, limit });
  }

  @Post("users")
  @Roles("ADMIN")
  createStaff(@Body() body: CreateStaffDto) {
    return this.admin.createStaff(body);
  }

  @Patch("users/:id/role")
  @Roles("ADMIN")
  changeRole(
    @CurrentUser() admin: SessionUser,
    @Param("id") id: string,
    @Body() body: RoleDto,
  ) {
    return this.admin.changeRole(admin.id, id, body.role);
  }

  @Patch("users/:id/status")
  @Roles("ADMIN")
  setStatus(
    @CurrentUser() admin: SessionUser,
    @Param("id") id: string,
    @Body() body: StatusDto,
  ) {
    return this.admin.setStatus(admin.id, id, body.status);
  }
}

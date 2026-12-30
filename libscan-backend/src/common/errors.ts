import { HttpException } from "@nestjs/common";

/**
 * Kode galat -> status HTTP. Bentuk respons akhir selalu
 * `{ statusCode, code, message, errors? }` (lihat http-exception.filter.ts).
 */
export const ERROR_STATUS: Record<string, number> = {
  VALIDATION_FAILED: 400,
  INVALID_CREDENTIALS: 401,
  ACCOUNT_NOT_VERIFIED: 403,
  ACCOUNT_NOT_ACTIVE: 403,
  ACCOUNT_INACTIVE: 403,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  ALREADY_EXISTS: 409,
  COPY_NOT_AVAILABLE: 409,
  COPY_NOT_FOUND: 404,
  COPY_LOST: 409,
  BORROWED_BY_YOU: 409,
  COPY_RESERVED_FOR_OTHER: 409,
  HAS_UNPAID_FINE: 409,
  HAS_OVERDUE_LOAN: 409,
  LOAN_LIMIT_REACHED: 409,
  ALREADY_BORROWING_TITLE: 409,
  LOAN_NOT_FOUND: 404,
  LOAN_NOT_ACTIVE: 409,
  RENEWAL_LIMIT_REACHED: 409,
  BOOK_HAS_WAITING_RESERVATIONS: 409,
  LOAN_CHANGED: 409,
  COPY_MARKED_LOST: 409,
  NO_ACTIVE_LOAN: 409,
  RETURN_FAILED: 500,
  RATE_LIMITED: 429,
  TOKEN_INVALID: 400,
  TOKEN_EXPIRED: 400,
  TOKEN_USED: 400,
  CANNOT_CHANGE_SELF: 409,
  LAST_ADMIN: 409,
  ALREADY_PAID: 409,
  DUPLICATE_BOOK: 409,
  BOOK_IN_USE: 409,
  BOOK_HIDDEN: 409,
  COPY_NOT_DELETABLE: 409,
  NOT_CANCELLABLE: 409,
  COPY_AVAILABLE_NOW: 409,
  NO_COPIES_IN_CIRCULATION: 409,
  RESERVATION_LIMIT_REACHED: 409,
  NO_UNPAID: 409,
  PAY_FAILED: 500,
  UNAUTHORIZED: 401,
};

export class ApiError extends HttpException {
  constructor(code: string, message: string, errors?: Record<string, string>) {
    const statusCode = ERROR_STATUS[code] ?? 400;
    super({ statusCode, code, message, ...(errors ? { errors } : {}) }, statusCode);
  }
}

export function fail(code: string, message: string, errors?: Record<string, string>): never {
  throw new ApiError(code, message, errors);
}

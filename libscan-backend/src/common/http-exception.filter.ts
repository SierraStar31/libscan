import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { Response } from "express";

type ErrorBody = {
  statusCode: number;
  code: string;
  message: string;
  errors?: Record<string, string>;
};

/**
 * Normalisasi semua error ke bentuk `{ statusCode, code, message, errors? }`.
 * Pesan dari HttpException yang hanya berupa string diberi kode umum.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const body = toErrorBody(exception);
    response.status(body.statusCode).json(body);
  }
}

function toErrorBody(exception: unknown): ErrorBody {
  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    const payload = exception.getResponse();

    if (typeof payload === "object" && payload !== null) {
      const record = payload as Record<string, unknown>;
      if (typeof record.code === "string" && typeof record.message === "string") {
        return {
          statusCode: status,
          code: record.code,
          message: record.message,
          ...(record.errors ? { errors: record.errors as Record<string, string> } : {}),
        };
      }

      // ValidationPipe: { message: string[], error, statusCode }
      if (Array.isArray(record.message)) {
        return {
          statusCode: status,
          code: "VALIDATION_FAILED",
          message: "Data yang dikirim tidak valid",
          errors: messagesToFieldErrors(record.message),
        };
      }
    }

    return {
      statusCode: status,
      code:
        status === HttpStatus.UNAUTHORIZED
          ? "UNAUTHORIZED"
          : status === HttpStatus.TOO_MANY_REQUESTS
            ? "RATE_LIMITED"
            : "ERROR",
      message:
        status === HttpStatus.TOO_MANY_REQUESTS
          ? "Terlalu banyak permintaan, coba lagi nanti"
          : typeof payload === "string"
            ? payload
            : exception.message,
    };
  }

  console.error("Unhandled error:", exception);
  return {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    code: "INTERNAL_ERROR",
    message: "Terjadi kesalahan pada server",
  };
}

/** ["title must be a string", "price must be an integer"] -> { title: "...", price: "..." } */
function messagesToFieldErrors(messages: string[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const message of messages) {
    const field = message.split(" ")[0];
    if (field && !errors[field]) errors[field] = message;
  }
  return errors;
}

import axios from "axios";

/**
 * Klien HTTP untuk komponen client. Semua permintaan lewat proxy Next.js
 * (`/api/proxy/...`) yang meneruskan ke backend NestJS dengan cookie sesi
 * sebagai Bearer — jadi axios tidak perlu tahu soal token.
 */
export const http = axios.create({
  baseURL: "/api/proxy",
  timeout: 15_000,
  headers: { "Content-Type": "application/json" },
});

/** Bentuk galat seragam dari backend: { statusCode, code, message, errors? } */
export type ApiError = {
  statusCode: number;
  code: string;
  message: string;
  errors?: Record<string, string>;
};

export function toApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as Partial<ApiError> | undefined;
    if (data && typeof data === "object" && typeof data.message === "string") {
      return {
        statusCode: data.statusCode ?? error.response?.status ?? 0,
        code: data.code ?? "ERROR",
        message: data.message,
        ...(data.errors ? { errors: data.errors } : {}),
      };
    }

    if (error.code === "ECONNABORTED") {
      return {
        statusCode: 0,
        code: "TIMEOUT",
        message: "Server tidak merespons. Coba lagi.",
      };
    }

    return {
      statusCode: 0,
      code: "NETWORK",
      message: "Terjadi kendala koneksi. Coba lagi.",
    };
  }

  return {
    statusCode: 0,
    code: "UNKNOWN",
    message: error instanceof Error ? error.message : "Terjadi kesalahan.",
  };
}

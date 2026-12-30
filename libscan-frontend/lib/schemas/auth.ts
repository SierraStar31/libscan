import { z } from "zod";
import {
  campusEmailSchema,
  identifierSchema,
  nameSchema,
  nimSchema,
  passwordSchema,
} from "./common";

export const loginSchema = z.object({
  identifier: identifierSchema,
  password: z.string().min(1, "Password wajib diisi"),
});

export const registerSchema = z
  .object({
    nim: nimSchema,
    email: z.string().trim().toLowerCase(),
    name: nameSchema,
    password: passwordSchema,
    confirmation: z.string().min(1, "Konfirmasi password wajib diisi"),
  })
  .superRefine((values, ctx) => {
    const emailCheck = campusEmailSchema(values.nim).safeParse(values.email);
    if (!emailCheck.success) {
      ctx.addIssue({
        code: "custom",
        path: ["email"],
        message: emailCheck.error.issues[0]?.message ?? "Email kampus tidak valid",
      });
    }
    if (values.password !== values.confirmation) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmation"],
        message: "Konfirmasi password tidak sama",
      });
    }
  });

export const resendVerificationSchema = z.object({
  identifier: identifierSchema,
});

export const forgotPasswordSchema = z.object({
  identifier: identifierSchema,
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Token wajib diisi"),
    password: passwordSchema,
    confirmation: z.string().min(1, "Konfirmasi password wajib diisi"),
  })
  .refine((values) => values.password === values.confirmation, {
    path: ["confirmation"],
    message: "Konfirmasi password tidak sama",
  });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

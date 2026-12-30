import { z } from "zod";
import { emailSchema, passwordSchema } from "./common";

export const createStaffSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi"),
  email: emailSchema,
  password: passwordSchema,
  role: z.enum(["STAFF", "ADMIN"], { message: "Peran harus Petugas atau Admin" }),
});

export type CreateStaffValues = z.infer<typeof createStaffSchema>;

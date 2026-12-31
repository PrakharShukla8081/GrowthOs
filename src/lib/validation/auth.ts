import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address").max(254));
const newPassword = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128, "Use 128 characters or fewer");
export const nameSchema = z.string().trim().min(1, "Enter your name").max(80, "Use 80 characters or fewer");

export const signupSchema = z.object({ name: nameSchema, email, password: newPassword });
export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password").max(128) });
export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords don't match" });
export const changePasswordSchema = z
  .object({ current: z.string().min(1, "Enter your current password"), password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords don't match" });

import { z } from "zod";

const email = z.string().trim().toLowerCase().max(254).email("Enter a valid email address");
const password = z
  .string()
  .min(12, "Use at least 12 characters")
  .max(128, "Too long")
  .regex(/[a-z]/i, "Include a letter")
  .regex(/\d/, "Include a number");

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(128),
});

export const signUpSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  company: z.string().trim().min(2, "Enter your company name").max(80),
  email,
  password,
});

export const forgotSchema = z.object({ email });

export const resetSchema = z
  .object({ password, confirm: z.string().max(128) })
  .refine((v) => v.password === v.confirm, { message: "Passwords don't match", path: ["confirm"] });

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type ForgotInput = z.infer<typeof forgotSchema>;
export type ResetInput = z.infer<typeof resetSchema>;

/** 0–4 strength score for UI feedback only (validation is the schema). */
export function passwordStrength(pw: string) {
  let s = 0;
  if (pw.length >= 12) s++;
  if (pw.length >= 16) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}

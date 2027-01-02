import { z } from "zod";

export const passwordRegex =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;

export const PASSWORD_VALIDATION_MESSAGE =
  "Password must contain uppercase, lowercase, number and special characters";

export function isValidPassword(password: string): boolean {
  return passwordRegex.test(password);
}

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address."),
  password: z
    .string()
    .min(1, "Enter your password."),
});

export const authSessionSchema = z.object({
  message: z.string(),

  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  expires_in: z.number().positive(),
  token_type: z.literal("Bearer"),

  user: z.object({
    id: z.string().min(1),
    name: z.string(),
    email: z.string().email(),
    phone: z.string().nullable().optional(),
    role: z.string(),
    account_status: z.string(),
  }),
});

export type SignInValues = z.infer<typeof signInSchema>;
export type AuthSession = z.infer<typeof authSessionSchema>;
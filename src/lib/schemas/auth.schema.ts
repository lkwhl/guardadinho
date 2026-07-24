import { z } from "zod";

export const LoginInputSchema = z.object({
  email: z.email("Informe um email válido"),
  password: z.string().min(1, "Informe sua senha"),
});

export type LoginInput = z.infer<typeof LoginInputSchema>;

// RF03/RF14/RF17 (spec 020) — mínimo de 8 caracteres em cadastro,
// redefinição e troca de senha.
const NewPasswordSchema = z
  .string()
  .min(8, "A senha deve ter pelo menos 8 caracteres");

export const SignupInputSchema = z
  .object({
    email: z.email("Informe um email válido"),
    password: NewPasswordSchema,
    confirmPassword: z.string().min(1, "Confirme sua senha"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "As senhas não coincidem",
    path: ["confirmPassword"],
  });

export type SignupInput = z.infer<typeof SignupInputSchema>;

export const ForgotPasswordInputSchema = z.object({
  email: z.email("Informe um email válido"),
});

export type ForgotPasswordInput = z.infer<typeof ForgotPasswordInputSchema>;

export const ResetPasswordInputSchema = z
  .object({
    password: NewPasswordSchema,
    confirmPassword: z.string().min(1, "Confirme sua senha"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "As senhas não coincidem",
    path: ["confirmPassword"],
  });

export type ResetPasswordInput = z.infer<typeof ResetPasswordInputSchema>;

export const ChangePasswordInputSchema = z
  .object({
    password: NewPasswordSchema,
    confirmPassword: z.string().min(1, "Confirme sua senha"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "As senhas não coincidem",
    path: ["confirmPassword"],
  });

export type ChangePasswordInput = z.infer<typeof ChangePasswordInputSchema>;

import { z } from "zod";

export const LoginInputSchema = z.object({
  email: z.email("Informe um email válido"),
  password: z.string().min(1, "Informe sua senha"),
});

export type LoginInput = z.infer<typeof LoginInputSchema>;

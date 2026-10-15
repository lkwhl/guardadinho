"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Campo, ErroCampo, Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { useResetPassword } from "@/hooks/use-reset-password";
import {
  ResetPasswordInputSchema,
  type ResetPasswordInput,
} from "@/lib/schemas/auth.schema";

export function ResetPasswordForm() {
  const router = useRouter();
  const resetPassword = useResetPassword();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(ResetPasswordInputSchema),
  });

  function onSubmit(data: ResetPasswordInput) {
    resetPassword.mutate(data, {
      onSuccess: () => {
        // RF13/ADR-002 — a sessão de recuperação já autentica; vai direto
        // pro dashboard, sem exigir novo login.
        router.push("/");
        router.refresh();
      },
      onError: (error) => {
        toast.error(error.message);
      },
    });
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="w-full max-w-[380px] space-y-7"
    >
      <div className="space-y-1.5">
        <h1 className="font-serif text-title-l font-semibold text-text-1">
          Defina uma nova senha
        </h1>
        <p className="text-body-l text-text-2">
          Escolha uma nova senha para acessar sua conta.
        </p>
      </div>

      <div className="space-y-4">
        <Campo>
          <Label htmlFor="password">Nova senha</Label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          <ErroCampo>{errors.password?.message}</ErroCampo>
        </Campo>

        <Campo>
          <Label htmlFor="confirmPassword">Confirmar nova senha</Label>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            {...register("confirmPassword")}
          />
          <ErroCampo>{errors.confirmPassword?.message}</ErroCampo>
        </Campo>
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full"
        carregando={resetPassword.isPending}
      >
        Salvar nova senha
      </Button>
    </form>
  );
}

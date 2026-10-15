"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Campo, ErroCampo, Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { useChangePassword } from "@/hooks/use-change-password";
import {
  ChangePasswordInputSchema,
  type ChangePasswordInput,
} from "@/lib/schemas/auth.schema";

export function ChangePasswordForm() {
  const changePassword = useChangePassword();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(ChangePasswordInputSchema),
  });

  function onSubmit(data: ChangePasswordInput) {
    changePassword.mutate(data, {
      onSuccess: () => {
        toast.success("Senha atualizada.");
        reset();
      },
      onError: (error) => {
        toast.error(error.message);
      },
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex w-full flex-col gap-5">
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

      <Button type="submit" size="lg" carregando={changePassword.isPending}>
        {changePassword.isPending ? "Salvando…" : "Salvar nova senha"}
      </Button>
    </form>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, ErroCampo, Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { useSignup } from "@/hooks/use-signup";
import { SignupInputSchema, type SignupInput } from "@/lib/schemas/auth.schema";

export function SignupForm() {
  const router = useRouter();
  const signup = useSignup();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupInput>({
    resolver: zodResolver(SignupInputSchema),
  });

  function onSubmit(data: SignupInput) {
    signup.mutate(data, {
      onSuccess: () => {
        router.push("/signup/confirm-email");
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
          Crie sua conta
        </h1>
        <p className="text-body-l text-text-2">
          Comece a planejar seus próximos meses.
        </p>
      </div>

      <div className="space-y-4">
        <Campo>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="voce@email.com"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
          <ErroCampo>{errors.email?.message}</ErroCampo>
        </Campo>

        <Campo>
          <Label htmlFor="password">Senha</Label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          <ErroCampo>{errors.password?.message}</ErroCampo>
        </Campo>

        <Campo>
          <Label htmlFor="confirmPassword">Confirmar senha</Label>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            {...register("confirmPassword")}
          />
          <ErroCampo>{errors.confirmPassword?.message}</ErroCampo>
        </Campo>
      </div>

      <Button type="submit" size="lg" className="w-full" carregando={signup.isPending}>
        Criar conta
      </Button>

      <p className="text-center text-body-m text-text-2">
        Já tem conta?{" "}
        <Link href="/login" className="inline-flex min-h-12 items-center font-semibold text-link hover:underline">
          Entrar
        </Link>
      </p>
    </form>
  );
}

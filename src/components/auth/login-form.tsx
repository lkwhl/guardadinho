"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, ErroCampo, Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { useLogin } from "@/hooks/use-login";
import { LoginInputSchema, type LoginInput } from "@/lib/schemas/auth.schema";

export function LoginForm({
  sessaoExpirada,
  linkInvalido,
}: {
  sessaoExpirada: boolean;
  linkInvalido: boolean;
}) {
  const router = useRouter();
  const login = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(LoginInputSchema),
  });

  useEffect(() => {
    if (sessaoExpirada) {
      toast.warning("Sua sessão expirou. Faça login novamente.");
    }
  }, [sessaoExpirada]);

  useEffect(() => {
    if (linkInvalido) {
      toast.error("Esse link não é mais válido. Tente novamente.");
    }
  }, [linkInvalido]);

  function onSubmit(data: LoginInput) {
    login.mutate(data, {
      onSuccess: () => {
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
          Bom te ver de volta
        </h1>
        <p className="text-body-l text-text-2">
          Entre para ver como está sua projeção este mês.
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
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Senha</Label>
            <Link
              href="/forgot-password"
              className="alvo-toque text-body-m font-semibold text-link hover:underline"
            >
              Esqueci minha senha
            </Link>
          </div>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          <ErroCampo>{errors.password?.message}</ErroCampo>
        </Campo>
      </div>

      <Button type="submit" size="lg" className="w-full" carregando={login.isPending}>
        Entrar
      </Button>

      <p className="text-center text-body-m text-text-2">
        Ainda não tem conta?{" "}
        <Link href="/signup" className="inline-flex min-h-12 items-center font-semibold text-link hover:underline">
          Criar conta
        </Link>
      </p>
    </form>
  );
}

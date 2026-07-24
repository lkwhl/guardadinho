"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
        <h1 className="font-serif text-2xl font-semibold text-ink">
          Bom te ver de volta
        </h1>
        <p className="text-sm text-ink-secondary">
          Entre para ver como está sua projeção este mês.
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="voce@email.com"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-sm text-destructive">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Senha</Label>
            <Link
              href="/forgot-password"
              className="text-sm font-medium text-accent-link hover:underline"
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
          {errors.password && (
            <p className="text-sm text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={login.isPending}>
        {login.isPending ? "Entrando..." : "Entrar"}
      </Button>

      <p className="text-center text-sm text-ink-secondary">
        Ainda não tem conta?{" "}
        <Link href="/signup" className="font-medium text-accent-link hover:underline">
          Criar conta
        </Link>
      </p>
    </form>
  );
}

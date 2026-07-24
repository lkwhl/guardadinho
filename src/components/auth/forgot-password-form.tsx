"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForgotPassword } from "@/hooks/use-forgot-password";
import {
  ForgotPasswordInputSchema,
  type ForgotPasswordInput,
} from "@/lib/schemas/auth.schema";

export function ForgotPasswordForm({
  linkInvalido,
}: {
  linkInvalido: boolean;
}) {
  const [enviado, setEnviado] = useState(false);
  const forgotPassword = useForgotPassword();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(ForgotPasswordInputSchema),
  });

  useEffect(() => {
    if (linkInvalido) {
      toast.error("Esse link não é mais válido. Peça um novo abaixo.");
    }
  }, [linkInvalido]);

  function onSubmit(data: ForgotPasswordInput) {
    forgotPassword.mutate(data, {
      onSuccess: () => setEnviado(true),
      onError: (error) => {
        toast.error(error.message);
      },
    });
  }

  if (enviado) {
    return (
      <div className="w-full max-w-[380px] space-y-5 text-center">
        <MailCheck className="mx-auto size-10 text-accent" strokeWidth={1.5} />
        <div className="space-y-1.5">
          <h1 className="font-serif text-2xl font-semibold text-ink">
            Verifique seu email
          </h1>
          {/* RF09/RNF06 — mensagem sempre igual, independente de o email
              existir ou não no sistema. */}
          <p className="text-sm text-ink-secondary">
            Se esse email tiver uma conta no Guardadinho, enviamos um link
            para redefinir a senha.
          </p>
        </div>
        <Link
          href="/login"
          className="inline-block text-sm font-medium text-accent-link hover:underline"
        >
          Voltar para o login
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="w-full max-w-[380px] space-y-7"
    >
      <div className="space-y-1.5">
        <h1 className="font-serif text-2xl font-semibold text-ink">
          Esqueceu sua senha?
        </h1>
        <p className="text-sm text-ink-secondary">
          Informe seu email e enviaremos um link para redefinir a senha.
        </p>
      </div>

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

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={forgotPassword.isPending}
      >
        {forgotPassword.isPending ? "Enviando..." : "Enviar link de redefinição"}
      </Button>

      <p className="text-center text-sm text-ink-secondary">
        Lembrou a senha?{" "}
        <Link href="/login" className="font-medium text-accent-link hover:underline">
          Entrar
        </Link>
      </p>
    </form>
  );
}

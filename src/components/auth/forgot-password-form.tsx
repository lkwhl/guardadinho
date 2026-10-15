"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, ErroCampo, Label } from "@/components/ui/label";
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
          <h1 className="font-serif text-title-l font-semibold text-text-1">
            Verifique seu email
          </h1>
          {/* RF09/RNF06 — mensagem sempre igual, independente de o email
              existir ou não no sistema. */}
          <p className="text-body-l text-text-2">
            Se esse email tiver uma conta no Guardadinho, enviamos um link
            para redefinir a senha.
          </p>
        </div>
        <Link
          href="/login"
          className="inline-flex min-h-12 items-center text-body-m font-semibold text-link hover:underline"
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
        <h1 className="font-serif text-title-l font-semibold text-text-1">
          Esqueceu sua senha?
        </h1>
        <p className="text-body-l text-text-2">
          Informe seu email e enviaremos um link para redefinir a senha.
        </p>
      </div>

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

      <Button
        type="submit"
        size="lg"
        className="w-full"
        carregando={forgotPassword.isPending}
      >
        Enviar link de redefinição
      </Button>

      <p className="text-center text-body-m text-text-2">
        Lembrou a senha?{" "}
        <Link href="/login" className="inline-flex min-h-12 items-center font-semibold text-link hover:underline">
          Entrar
        </Link>
      </p>
    </form>
  );
}

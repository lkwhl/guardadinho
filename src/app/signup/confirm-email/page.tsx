import Link from "next/link";
import { MailCheck } from "lucide-react";

import { AuthLayout } from "@/components/auth/auth-layout";

export default function ConfirmEmailPage() {
  return (
    <AuthLayout>
      <div className="w-full max-w-[380px] space-y-5 text-center">
        <MailCheck className="mx-auto size-10 text-accent" strokeWidth={1.5} />
        <div className="space-y-1.5">
          <h1 className="font-serif text-title-l font-semibold text-text-1">
            Confirme seu email
          </h1>
          <p className="text-body-l text-text-2">
            Enviamos um link de confirmação para o email informado. Clique no
            link para ativar sua conta e entrar automaticamente.
          </p>
        </div>
        <Link
          href="/login"
          className="inline-flex min-h-12 items-center text-body-m font-semibold text-link hover:underline"
        >
          Voltar para o login
        </Link>
      </div>
    </AuthLayout>
  );
}

import Link from "next/link";
import { MailCheck } from "lucide-react";

import { AuthLayout } from "@/components/auth/auth-layout";

export default function ConfirmEmailPage() {
  return (
    <AuthLayout>
      <div className="w-full max-w-[380px] space-y-5 text-center">
        <MailCheck className="mx-auto size-10 text-accent" strokeWidth={1.5} />
        <div className="space-y-1.5">
          <h1 className="font-serif text-2xl font-semibold text-ink">
            Confirme seu email
          </h1>
          <p className="text-sm text-ink-secondary">
            Enviamos um link de confirmação para o email informado. Clique no
            link para ativar sua conta e entrar automaticamente.
          </p>
        </div>
        <Link
          href="/login"
          className="inline-block text-sm font-medium text-accent-link hover:underline"
        >
          Voltar para o login
        </Link>
      </div>
    </AuthLayout>
  );
}

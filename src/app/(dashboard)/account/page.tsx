"use client";

import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { useUsuario } from "@/components/providers/usuario-provider";
import { AppBar } from "@/components/ui/app-bar";
import { Card, CardCabecalho } from "@/components/ui/card";

/** Conta (spec 038, RF53): dados da sessão e troca de senha. */
export default function AccountPage() {
  const usuario = useUsuario();
  const inicial = (usuario?.nome || usuario?.email || "?").charAt(0).toUpperCase();

  return (
    <div className="flex flex-1 flex-col">
      <AppBar titulo="Conta" />

      <div className="flex flex-col gap-4 pt-2">
        <Card className="flex items-center gap-3 p-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-brand text-title-s font-semibold text-on-brand">
            {inicial}
          </span>
          <div className="min-w-0 flex-1">
            {usuario?.nome && (
              <p className="truncate text-body-l font-semibold text-text-1">{usuario.nome}</p>
            )}
            <p className="truncate text-[13px] leading-[18px] text-text-3">{usuario?.email}</p>
          </div>
        </Card>

        <Card>
          <CardCabecalho
            titulo="Trocar senha"
            subtitulo="Troque a senha usada para entrar no Guardadinho."
          />
          <div className="px-4 pb-4 pt-3">
            <ChangePasswordForm />
          </div>
        </Card>
      </div>
    </div>
  );
}

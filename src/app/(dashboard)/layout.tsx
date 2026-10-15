import { BarraInferiorMobile } from "@/components/layout/navegacao-mobile";
import { Sidebar } from "@/components/layout/sidebar";
import { EnvioAcoesPendentes } from "@/components/providers/envio-acoes-pendentes";
import { UsuarioProvider } from "@/components/providers/usuario-provider";
import { buscarUsuarioAtual } from "@/lib/queries/usuario";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const usuario = await buscarUsuarioAtual();

  return (
    <UsuarioProvider usuario={usuario}>
      <div className="flex min-h-full flex-1 flex-col min-[980px]:flex-row">
        <Sidebar />
        <main className="flex min-w-0 flex-1 flex-col">
          {/*
           * Coluna única das telas do DS (spec 038, RF12): margem de 16px no
           * celular e espaço da barra inferior + safe area; no desktop, coluna
           * central de até 720px.
           */}
          <div className="mx-auto flex w-full max-w-[720px] flex-1 flex-col px-4 pb-[calc(96px+env(safe-area-inset-bottom))] min-[980px]:px-8 min-[980px]:pb-16 min-[980px]:pt-6">
            {children}
          </div>
        </main>
        <BarraInferiorMobile />
        <EnvioAcoesPendentes />
      </div>
    </UsuarioProvider>
  );
}

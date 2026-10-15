"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, LogOut } from "lucide-react";

import {
  HREF_CONTA,
  isActive,
  NAV_BARRA_INFERIOR,
  NAV_MAIS,
  type NavItem,
} from "@/components/layout/navegacao";
import { SeletorTema } from "@/components/layout/seletor-tema";
import { useUsuario } from "@/components/providers/usuario-provider";
import { buttonVariants } from "@/components/ui/button";
import { ItemAcao } from "@/components/ui/lista";
import { Sheet, SheetCorpo } from "@/components/ui/sheet";
import { useSair } from "@/hooks/use-logout";
import { cn } from "@/lib/utils";

function ItemBarra({
  rotulo,
  icone: Icone,
  ativo,
}: {
  rotulo: string;
  icone: NavItem["icon"];
  ativo: boolean;
}) {
  return (
    <>
      <span
        className={cn(
          "flex h-[30px] w-14 items-center justify-center rounded-full transition-colors duration-[200ms]",
          ativo && "bg-action-tonal text-action-tonal-text"
        )}
      >
        <Icone className="size-[22px]" strokeWidth={ativo ? 2.2 : 1.8} />
      </span>
      <span className={cn("text-caption leading-[14px]", ativo ? "font-semibold" : "font-medium")}>
        {rotulo}
      </span>
    </>
  );
}

const classesItem = (ativo: boolean) =>
  cn(
    "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus",
    ativo ? "text-text-1" : "text-text-3"
  );

/** Cabeçalho da conta no "Mais": avatar, nome, e-mail e "Conta". */
function CabecalhoConta({ onNavegar }: { onNavegar: () => void }) {
  const usuario = useUsuario();
  const inicial = (usuario?.nome || usuario?.email || "?").charAt(0).toUpperCase();

  return (
    <div className="flex items-center gap-3 px-3 pb-3">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-brand text-title-s font-semibold text-on-brand">
        {inicial}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-body-l font-semibold text-text-1">{usuario?.nome}</p>
        <p className="truncate text-[13px] leading-[18px] text-text-3">{usuario?.email}</p>
      </div>
      <Link
        href={HREF_CONTA}
        onClick={onNavegar}
        className={buttonVariants({ variant: "outline", size: "sm" })}
      >
        Conta
      </Link>
    </div>
  );
}

/**
 * Barra inferior fixa do DS (spec 038, RF07–RF09): Início, Transações,
 * Dívidas, Recorrentes e "Mais", que abre o sheet com as demais telas,
 * tema e sair. "Mais" fica ativo quando a rota é um de seus itens.
 */
export function BarraInferiorMobile() {
  const pathname = usePathname();
  const [maisAberto, setMaisAberto] = useState(false);
  const { sair, saindo } = useSair();

  const maisAtivo =
    maisAberto ||
    [...NAV_MAIS.map((item) => item.href), HREF_CONTA].some((href) => isActive(pathname, href));
  const fechar = () => setMaisAberto(false);

  return (
    <>
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-30 flex h-[calc(64px+env(safe-area-inset-bottom))] border-t border-border bg-surface-card pb-[env(safe-area-inset-bottom)] min-[980px]:hidden"
      >
        {NAV_BARRA_INFERIOR.map((item) => {
          const ativo = !maisAberto && isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={ativo ? "page" : undefined}
              className={classesItem(ativo)}
            >
              <ItemBarra rotulo={item.label} icone={item.icon} ativo={ativo} />
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMaisAberto(true)}
          aria-haspopup="dialog"
          aria-expanded={maisAberto}
          className={classesItem(maisAtivo)}
        >
          <ItemBarra rotulo="Mais" icone={LayoutGrid} ativo={maisAtivo} />
        </button>
      </nav>

      <Sheet open={maisAberto} onOpenChange={setMaisAberto} rotulo="Mais">
        <SheetCorpo className="px-2 pt-3">
          <CabecalhoConta onNavegar={fechar} />
          <div className="flex flex-col border-t border-divider pt-2">
            {NAV_MAIS.map((item) => (
              <ItemAcao
                key={item.href}
                href={item.href}
                icone={item.icon}
                titulo={item.label}
                tom="neutro"
                ativo={isActive(pathname, item.href)}
                onClick={fechar}
              />
            ))}
          </div>
          <div className="mt-2 border-t border-divider pt-2">
            <SeletorTema />
            <ItemAcao
              icone={LogOut}
              titulo={saindo ? "Saindo…" : "Sair"}
              destrutivo
              semChevron
              desabilitado={saindo}
              onClick={() => {
                fechar();
                sair();
              }}
            />
          </div>
        </SheetCorpo>
      </Sheet>
    </>
  );
}

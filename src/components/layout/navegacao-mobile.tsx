"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, MoreHorizontal, User } from "lucide-react";

import {
  isActive,
  NAV_BARRA_INFERIOR,
  NAV_MAIS,
  type NavItem,
} from "@/components/layout/navegacao";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useSair } from "@/hooks/use-logout";
import { cn } from "@/lib/utils";

/** Barra superior mobile com a marca (spec 035, RF10/RF11). */
export function BarraSuperiorMobile() {
  return (
    <header className="sticky top-0 z-30 flex items-center gap-2.5 bg-primary px-5 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] min-[980px]:hidden">
      {/* eslint-disable-next-line @next/next/no-img-element -- asset estático 28x28, sem necessidade do pipeline de otimização do next/image */}
      <img src="/guardadinho-favicon.svg" alt="" width={28} height={28} />
      <span className="font-serif text-lg font-semibold text-primary-foreground">
        Guardadinho
      </span>
    </header>
  );
}

function ItemBarra({
  item,
  ativo,
}: {
  item: NavItem;
  ativo: boolean;
}) {
  const { href, label, icon: Icon } = item;
  return (
    <Link
      href={href}
      aria-current={ativo ? "page" : undefined}
      className={cn(
        "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium",
        ativo ? "text-primary" : "text-ink-muted-text"
      )}
    >
      <Icon className="size-[22px]" strokeWidth={ativo ? 2.2 : 1.8} />
      <span className="max-w-full truncate px-1">{label}</span>
    </Link>
  );
}

function ItemMais({
  href,
  label,
  icon: Icon,
  ativo,
  onSelecionar,
}: NavItem & { ativo: boolean; onSelecionar: () => void }) {
  return (
    <Link
      href={href}
      onClick={onSelecionar}
      aria-current={ativo ? "page" : undefined}
      className={cn(
        "flex min-h-12 items-center gap-3 rounded-[10px] px-3 text-[15px]",
        ativo ? "bg-accent-soft-bg font-semibold text-ink" : "text-ink hover:bg-muted"
      )}
    >
      <Icon className="size-5 shrink-0 text-ink-muted-text" strokeWidth={1.8} />
      {label}
    </Link>
  );
}

/**
 * Barra inferior fixa (spec 035, RF07-RF09, ADR-001): 4 atalhos + "Mais",
 * que abre uma folha com o restante do menu, Conta e Sair. "Mais" fica
 * destacado quando a rota atual é um dos seus itens.
 */
export function BarraInferiorMobile() {
  const pathname = usePathname();
  const [maisAberto, setMaisAberto] = useState(false);
  const { sair, saindo } = useSair();

  const itensMais = [...NAV_MAIS, { href: "/account", label: "Conta", icon: User }];
  const maisAtivo = itensMais.some((item) => isActive(pathname, item.href));
  const fechar = () => setMaisAberto(false);

  return (
    <>
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-card-bg pb-[env(safe-area-inset-bottom)] min-[980px]:hidden"
      >
        {NAV_BARRA_INFERIOR.map((item) => (
          <ItemBarra key={item.href} item={item} ativo={isActive(pathname, item.href)} />
        ))}
        <button
          type="button"
          onClick={() => setMaisAberto(true)}
          aria-haspopup="dialog"
          aria-expanded={maisAberto}
          className={cn(
            "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium",
            maisAtivo ? "text-primary" : "text-ink-muted-text"
          )}
        >
          <MoreHorizontal className="size-[22px]" strokeWidth={maisAtivo ? 2.2 : 1.8} />
          Mais
        </button>
      </nav>

      <Sheet open={maisAberto} onOpenChange={setMaisAberto} side="bottom">
        <SheetContent className="gap-1 overflow-y-auto p-4">
          <div aria-hidden className="mx-auto mb-2 h-1 w-10 rounded-full bg-border" />
          <SheetTitle className="px-3 pb-2">Mais</SheetTitle>
          {itensMais.map((item) => (
            <ItemMais
              key={item.href}
              {...item}
              ativo={isActive(pathname, item.href)}
              onSelecionar={fechar}
            />
          ))}
          <button
            type="button"
            onClick={() => {
              fechar();
              sair();
            }}
            disabled={saindo}
            className="flex min-h-12 items-center gap-3 rounded-[10px] px-3 text-[15px] text-destructive hover:bg-muted disabled:opacity-50"
          >
            <LogOut className="size-5 shrink-0" strokeWidth={1.8} />
            {saindo ? "Saindo..." : "Sair"}
          </button>
        </SheetContent>
      </Sheet>
    </>
  );
}

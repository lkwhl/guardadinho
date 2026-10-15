"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, User } from "lucide-react";

import {
  HREF_CONTA,
  isActive,
  NAV_PRINCIPAL,
  NAV_SECUNDARIO,
  type NavItem,
} from "@/components/layout/navegacao";
import { SeletorTema } from "@/components/layout/seletor-tema";
import { useSair } from "@/hooks/use-logout";
import { cn } from "@/lib/utils";

const classesLink = (ativo: boolean) =>
  cn(
    "flex min-h-11 w-full items-center gap-3 rounded-[10px] px-3 text-body-m transition-colors duration-[200ms]",
    "focus-visible:outline-2 focus-visible:outline-focus",
    ativo
      ? "bg-white/12 font-semibold text-on-brand"
      : "text-on-brand-2 hover:bg-white/6 hover:text-on-brand"
  );

function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const { href, label, icon: Icon } = item;
  const ativo = isActive(pathname, href);
  return (
    <Link href={href} aria-current={ativo ? "page" : undefined} className={classesLink(ativo)}>
      <Icon className="size-[18px] shrink-0" strokeWidth={ativo ? 2.2 : 1.8} />
      {label}
    </Link>
  );
}

/**
 * Menu lateral desktop (≥980px — spec 038, RF12, ADR-008): mesmos destinos da
 * barra inferior e do "Mais", com tema, Conta e Sair.
 */
export function Sidebar() {
  const pathname = usePathname();
  const { sair, saindo } = useSair();

  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col overflow-y-auto bg-surface-brand py-6 min-[980px]:flex">
      <div className="flex shrink-0 items-center gap-2.5 px-6 pb-7">
        {/* eslint-disable-next-line @next/next/no-img-element -- asset estático 32x32, sem necessidade do pipeline de otimização do next/image */}
        <img src="/guardadinho-favicon.svg" alt="" width={32} height={32} />
        <span className="font-serif text-title-s font-semibold text-on-brand">Guardadinho</span>
      </div>

      <nav aria-label="Navegação principal" className="flex flex-1 flex-col gap-0.5 px-3">
        {NAV_PRINCIPAL.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} />
        ))}
        <div aria-hidden className="mx-3 my-3 h-px bg-white/10" />
        {NAV_SECUNDARIO.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} />
        ))}
      </nav>

      <div className="mt-4 flex flex-col gap-0.5 px-3">
        <div className="-mx-3">
          <SeletorTema sobreMarca />
        </div>
        <NavLink item={{ href: HREF_CONTA, label: "Conta", icon: User }} pathname={pathname} />
        <button type="button" onClick={sair} disabled={saindo} className={classesLink(false)}>
          <LogOut className="size-[18px] shrink-0" strokeWidth={1.8} />
          {saindo ? "Saindo…" : "Sair"}
        </button>
      </div>
    </aside>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, User } from "lucide-react";

import {
  isActive,
  NAV_PRINCIPAL,
  NAV_SECUNDARIO,
  type NavItem,
} from "@/components/layout/navegacao";
import { useSair } from "@/hooks/use-logout";
import { cn } from "@/lib/utils";

function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const { href, label, icon: Icon } = item;
  return (
    <Link
      href={href}
      aria-current={isActive(pathname, href) ? "page" : undefined}
      className={cn(
        "flex w-full items-center gap-3 rounded-[9px] px-3 py-2.5 text-sm transition-colors",
        isActive(pathname, href)
          ? "bg-white/10 text-primary-foreground"
          : "text-nav-inactive hover:bg-white/5 hover:text-primary-foreground"
      )}
    >
      <Icon className="size-[18px] shrink-0" strokeWidth={1.8} />
      {label}
    </Link>
  );
}

/**
 * Menu lateral desktop (≥980px, spec 011/032): coluna fixa de 248px. Abaixo
 * de 980px a navegação é a barra superior + barra inferior (spec 035).
 */
export function Sidebar() {
  const pathname = usePathname();
  const { sair, saindo } = useSair();

  return (
    <aside className="hidden w-[248px] shrink-0 flex-col bg-primary py-6 min-[980px]:flex">
      <div className="flex shrink-0 items-center gap-2.5 px-6 pb-7">
        {/* eslint-disable-next-line @next/next/no-img-element -- asset estático 32x32, sem necessidade do pipeline de otimização do next/image */}
        <img src="/guardadinho-favicon.svg" alt="" width={32} height={32} />
        <span className="font-serif text-lg font-semibold text-primary-foreground">
          Guardadinho
        </span>
      </div>

      <nav className="flex flex-1 flex-col gap-0.5 px-3">
        {NAV_PRINCIPAL.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} />
        ))}
        <div aria-hidden className="mx-3 my-3 h-px bg-white/10" />
        {NAV_SECUNDARIO.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} />
        ))}
      </nav>

      <Link
        href="/account"
        aria-current={isActive(pathname, "/account") ? "page" : undefined}
        className={cn(
          "mx-3 mt-4 flex items-center gap-3 rounded-[9px] px-3 py-2.5 text-sm transition-colors",
          isActive(pathname, "/account")
            ? "bg-white/10 text-primary-foreground"
            : "text-nav-inactive hover:bg-white/5 hover:text-primary-foreground"
        )}
      >
        <User className="size-[18px] shrink-0" strokeWidth={1.8} />
        Conta
      </Link>

      <button
        type="button"
        onClick={sair}
        disabled={saindo}
        className="mx-3 mt-4 flex items-center gap-3 rounded-[9px] px-3 py-2.5 text-sm text-nav-inactive transition-colors hover:bg-white/5 hover:text-primary-foreground disabled:opacity-50"
      >
        <LogOut className="size-[18px] shrink-0" strokeWidth={1.8} />
        {saindo ? "Saindo..." : "Sair"}
      </button>
    </aside>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Archive,
  ArrowLeftRight,
  CalendarDays,
  History,
  Landmark,
  LayoutDashboard,
  LogOut,
  Percent,
  Repeat,
  ShoppingCart,
  Tags,
  TrendingUp,
  User,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { useLogout } from "@/hooks/use-logout";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dia-a-dia", label: "Dia a dia", icon: CalendarDays },
  { href: "/transacoes", label: "Transações", icon: ArrowLeftRight },
  { href: "/categorias", label: "Categorias", icon: Tags },
  { href: "/regras", label: "Regras recorrentes", icon: Repeat },
  { href: "/fontes-renda", label: "Fontes de renda", icon: Wallet },
  { href: "/dividas", label: "Dívidas", icon: Landmark },
  { href: "/compras", label: "Compras", icon: ShoppingCart },
  { href: "/simulador", label: "Simulador", icon: TrendingUp },
  { href: "/configuracao-tributaria", label: "Configuração tributária", icon: Percent },
  { href: "/arquivo", label: "Arquivo", icon: Archive },
  { href: "/auditoria", label: "Auditoria", icon: History },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Shell de navegação (RF03-RF05, spec 011): coluna fixa de 248px em telas
 * ≥980px, barra horizontal rolável abaixo disso — breakpoint customizado
 * (não o `lg` de 1024px do Tailwind), substituindo o menu off-canvas
 * anterior (ADR-004).
 */
export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const logout = useLogout();

  function handleLogout() {
    logout.mutate(undefined, {
      onSuccess: () => {
        router.push("/login");
        router.refresh();
      },
      onError: () => {
        toast.error("Não foi possível encerrar a sessão. Tente novamente.");
      },
    });
  }

  return (
    <aside className="flex w-full shrink-0 flex-row items-center gap-3 bg-primary px-4 py-3 min-[980px]:w-[248px] min-[980px]:flex-col min-[980px]:items-stretch min-[980px]:gap-0 min-[980px]:px-0 min-[980px]:py-6">
      <div className="flex shrink-0 items-center gap-2.5 min-[980px]:px-6 min-[980px]:pb-7">
        {/* eslint-disable-next-line @next/next/no-img-element -- asset estático 32x32, sem necessidade do pipeline de otimização do next/image */}
        <img src="/guardadinho-favicon.svg" alt="" width={32} height={32} />
        <span className="hidden font-serif text-lg font-semibold text-primary-foreground min-[980px]:inline">
          Guardadinho
        </span>
      </div>

      <nav className="flex min-w-0 flex-1 flex-row gap-1 overflow-x-auto overflow-y-hidden min-[980px]:flex-col min-[980px]:gap-0.5 min-[980px]:overflow-visible min-[980px]:px-3">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(pathname, href) ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-3 whitespace-nowrap rounded-[9px] px-3 py-2.5 text-sm transition-colors min-[980px]:w-full min-[980px]:whitespace-normal",
              isActive(pathname, href)
                ? "bg-white/10 text-primary-foreground"
                : "text-nav-inactive hover:bg-white/5 hover:text-primary-foreground"
            )}
          >
            <Icon className="size-[18px] shrink-0" strokeWidth={1.8} />
            {label}
          </Link>
        ))}
      </nav>

      <Link
        href="/account"
        aria-current={isActive(pathname, "/account") ? "page" : undefined}
        className={cn(
          "flex shrink-0 items-center gap-3 whitespace-nowrap rounded-[9px] px-3 py-2.5 text-sm transition-colors min-[980px]:mx-3 min-[980px]:mt-4 min-[980px]:w-auto",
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
        onClick={handleLogout}
        disabled={logout.isPending}
        className="flex shrink-0 items-center gap-3 whitespace-nowrap rounded-[9px] px-3 py-2.5 text-sm text-nav-inactive transition-colors hover:bg-white/5 hover:text-primary-foreground disabled:opacity-50 min-[980px]:mx-3 min-[980px]:mt-4 min-[980px]:w-auto"
      >
        <LogOut className="size-[18px] shrink-0" strokeWidth={1.8} />
        {logout.isPending ? "Saindo..." : "Sair"}
      </button>
    </aside>
  );
}

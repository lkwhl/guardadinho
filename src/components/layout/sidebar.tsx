"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  History,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Percent,
  Repeat,
  ShoppingCart,
  Tags,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useLogout } from "@/hooks/use-logout";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transacoes", label: "Transações", icon: ArrowLeftRight },
  { href: "/categorias", label: "Categorias", icon: Tags },
  { href: "/regras", label: "Regras recorrentes", icon: Repeat },
  { href: "/fontes-renda", label: "Fontes de renda", icon: Wallet },
  { href: "/dividas", label: "Dívidas", icon: Landmark },
  { href: "/compras", label: "Compras", icon: ShoppingCart },
  { href: "/configuracao-tributaria", label: "Configuração tributária", icon: Percent },
  { href: "/auditoria", label: "Auditoria", icon: History },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-4">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onNavigate}
          aria-current={isActive(pathname, href) ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            isActive(pathname, href)
              ? "bg-muted text-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          <Icon className="size-4" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

function LogoutButton() {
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
    <Button
      type="button"
      variant="ghost"
      className="mx-4 mb-4 justify-start gap-3 text-muted-foreground hover:text-foreground"
      onClick={handleLogout}
      disabled={logout.isPending}
    >
      <LogOut className="size-4" />
      {logout.isPending ? "Saindo..." : "Sair"}
    </Button>
  );
}

export function Sidebar() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="flex items-center justify-between border-b border-border bg-background px-4 py-3 lg:hidden">
        <span className="text-sm font-semibold text-foreground">
          Guardadinho
        </span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir menu"
          className="rounded-md p-2 text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Menu className="size-5" />
        </button>
      </header>

      <Sheet open={open} onOpenChange={setOpen} side="left">
        <SheetContent className="p-0">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="text-sm font-semibold text-foreground">
              Guardadinho
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar menu"
              className="rounded-md p-2 text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-5" />
            </button>
          </div>
          <SidebarNav onNavigate={() => setOpen(false)} />
          <LogoutButton />
        </SheetContent>
      </Sheet>

      <aside className="hidden border-r border-border lg:flex lg:w-64 lg:flex-col">
        <div className="px-4 py-4">
          <span className="text-sm font-semibold text-foreground">
            Guardadinho
          </span>
        </div>
        <SidebarNav />
        <LogoutButton />
      </aside>
    </>
  );
}

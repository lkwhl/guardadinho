"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useLogout } from "@/hooks/use-logout";

/**
 * Header provisório — só existe pra abrigar o logout (RF11) enquanto não
 * há um layout de dashboard definido. Será substituído numa spec futura.
 */
export function Header() {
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
    <header className="flex items-center justify-between border-b border-border bg-background px-6 py-4">
      <span className="text-sm font-semibold text-foreground">
        Guardadinho
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleLogout}
        disabled={logout.isPending}
      >
        {logout.isPending ? "Saindo..." : "Sair"}
      </Button>
    </header>
  );
}

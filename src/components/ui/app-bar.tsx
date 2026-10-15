"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * App bar de tela do DS (56px): título Serif 22/28 + ações de ícone 48.
 * Fixa no topo da coluna (sticky), sobre `--surface-app`.
 */
export function AppBar({
  titulo,
  acoes,
  inicio,
  className,
}: {
  titulo: React.ReactNode;
  acoes?: React.ReactNode;
  inicio?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "sticky top-0 z-20 -mx-4 flex h-14 items-center gap-1 bg-surface-app pl-4 pr-1 pt-[env(safe-area-inset-top)] box-content min-[980px]:mx-0 min-[980px]:px-0",
        inicio && "pl-1",
        className
      )}
    >
      {inicio}
      <h1 className="min-w-0 flex-1 truncate font-serif text-[22px] leading-7 font-semibold text-text-1">
        {titulo}
      </h1>
      {acoes}
    </header>
  );
}

/** Botão só-ícone do DS (48×48, pressionado em `--divider`). */
export const BotaoIcone = React.forwardRef<
  HTMLButtonElement,
  React.ComponentProps<"button"> & { rotulo: string }
>(({ rotulo, className, children, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    aria-label={rotulo}
    title={rotulo}
    className={cn(
      "flex size-12 shrink-0 items-center justify-center rounded-full text-text-1 transition-colors hover:bg-divider active:bg-divider",
      "focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-40",
      className
    )}
    {...props}
  >
    {children}
  </button>
));
BotaoIcone.displayName = "BotaoIcone";

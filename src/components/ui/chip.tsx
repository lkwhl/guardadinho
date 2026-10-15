"use client";

import { cn } from "@/lib/utils";

/** Chip de filtro/seleção do DS (36px, pílula; ativo em `--action`). */
export function Chip({
  ativo,
  contagem,
  onClick,
  children,
  className,
}: {
  ativo: boolean;
  contagem?: number;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={cn(
        "alvo-toque inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-body-m font-medium transition-colors duration-[200ms]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        ativo
          ? "border-action bg-action text-action-text"
          : "border-border-strong bg-surface-card text-text-1 hover:bg-divider",
        className
      )}
    >
      {children}
      {contagem !== undefined && (
        <span
          className={cn(
            "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-caption font-semibold",
            ativo ? "bg-white/20 text-action-text" : "bg-divider text-text-2"
          )}
        >
          {contagem}
        </span>
      )}
    </button>
  );
}

/** Faixa de chips: rola na horizontal dentro de si mesma, nunca a página (RNF06). */
export function FaixaChips({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]", className)}
      {...props}
    />
  );
}

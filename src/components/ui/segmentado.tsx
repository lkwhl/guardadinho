"use client";

import { cn } from "@/lib/utils";

export interface OpcaoSegmentado<T extends string> {
  valor: T;
  rotulo: React.ReactNode;
  /** Nome acessível quando o rótulo é só ícone. */
  rotuloAcessivel?: string;
}

/** Segmentado do DS: trilho `--divider`, segmento ativo em card com elevação 1. */
export function Segmentado<T extends string>({
  opcoes,
  valor,
  onChange,
  rotulo,
  className,
}: {
  opcoes: OpcaoSegmentado<T>[];
  valor: T;
  onChange: (valor: T) => void;
  rotulo: string;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={rotulo}
      className={cn("flex gap-1 rounded-[14px] bg-divider p-1", className)}
    >
      {opcoes.map((opcao) => {
        const ativo = opcao.valor === valor;
        return (
          <button
            key={opcao.valor}
            type="button"
            role="radio"
            aria-checked={ativo}
            aria-label={opcao.rotuloAcessivel}
            onClick={() => onChange(opcao.valor)}
            className={cn(
              "flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[11px] px-2 text-body-m transition-colors duration-[200ms]",
              "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus",
              ativo
                ? "bg-surface-card font-semibold text-text-1 shadow-1"
                : "font-medium text-text-2 hover:text-text-1"
            )}
          >
            {opcao.rotulo}
          </button>
        );
      })}
    </div>
  );
}

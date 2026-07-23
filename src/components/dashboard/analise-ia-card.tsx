"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAnaliseIA } from "@/hooks/use-analise-ia";

interface AnaliseIACardProps {
  mesInicial: string;
  meses: number;
}

/**
 * Faixa de insight (RF08, spec 011) alimentada por `useAnaliseIA` — mesma
 * mutation por clique da spec 006 (sem chamada automática: evitaria custo
 * de LLM a cada carregamento do dashboard). Sem rótulo ou ícone "IA" (RF08).
 */
export function AnaliseIACard({ mesInicial, meses }: AnaliseIACardProps) {
  const analisar = useAnaliseIA();
  const [texto, setTexto] = useState<string | null>(null);

  function handleClick() {
    analisar.mutate(
      { mes_inicial: mesInicial, meses },
      {
        onSuccess: (resultado) => setTexto(resultado.texto),
        onError: (error) => toast.error(error.message),
      }
    );
  }

  if (!texto) {
    return (
      <div className="flex items-center justify-between gap-4 rounded-[14px] border border-border bg-card-bg px-5 py-4">
        <p className="text-sm text-ink-muted-text">
          Veja uma observação sobre como sua projeção está indo neste período.
        </p>
        <Button type="button" size="sm" onClick={handleClick} disabled={analisar.isPending}>
          {analisar.isPending ? "Gerando..." : "Gerar observação"}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3.5 rounded-[14px] bg-accent-soft-bg px-5 py-4">
      <span className="size-2 shrink-0 rounded-full bg-accent" />
      <p className="flex-1 text-sm text-accent-soft-text">{texto}</p>
      <button
        type="button"
        onClick={handleClick}
        disabled={analisar.isPending}
        className="shrink-0 text-xs font-medium text-accent-soft-text underline underline-offset-2 hover:text-ink disabled:opacity-50"
      >
        {analisar.isPending ? "Gerando..." : "Atualizar"}
      </button>
    </div>
  );
}

"use client";

import { useState } from "react";

import { DespesasCategoriaPizza } from "@/components/dashboard/despesas-categoria-pizza";
import type { ResumoDashboard } from "@/lib/queries/dashboard";
import { cn } from "@/lib/utils";

type Periodo = keyof ResumoDashboard["distribuicao"];

const PERIODOS: { key: Periodo; label: string; mensagemVazia: string }[] = [
  {
    key: "mes_atual",
    label: "Mês atual",
    mensagemVazia: "Nenhuma conta paga neste mês ainda.",
  },
  {
    key: "proximos_12",
    label: "Próximos 12 meses",
    mensagemVazia: "Sem despesas projetadas — gere a projeção na tela de Transações.",
  },
  {
    key: "ultimos_12",
    label: "Últimos 12 meses",
    mensagemVazia: "Nenhuma conta paga nos últimos 12 meses.",
  },
];

/**
 * Distribuição das despesas por categoria com seletor de período (RF08-RF10,
 * spec 033). Os três períodos chegam juntos no resumo: trocar o seletor só
 * muda o estado local, sem nova requisição (RF09).
 */
export function DistribuicaoCategorias({
  distribuicao,
}: {
  distribuicao: ResumoDashboard["distribuicao"];
}) {
  const [periodo, setPeriodo] = useState<Periodo>("mes_atual");
  const selecionado = PERIODOS.find((p) => p.key === periodo)!;

  return (
    <div className="space-y-4">
      <div role="tablist" className="flex flex-wrap gap-1.5">
        {PERIODOS.map((p) => (
          <button
            key={p.key}
            type="button"
            role="tab"
            aria-selected={periodo === p.key}
            onClick={() => setPeriodo(p.key)}
            className={cn(
              "rounded-full px-3 py-1 text-xs transition-colors",
              periodo === p.key
                ? "bg-primary font-semibold text-primary-foreground"
                : "bg-muted text-ink-muted-text hover:text-ink"
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      <DespesasCategoriaPizza
        categorias={distribuicao[periodo]}
        mensagemVazia={selecionado.mensagemVazia}
      />
    </div>
  );
}

"use client";

import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { useExcluirResgate } from "@/hooks/use-investimentos";
import type { Movimentacao } from "@/lib/queries/investimentos";
import { formatarDataIso } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/**
 * Aportes e resgates dos últimos 12 meses, mais recentes primeiro (spec 037,
 * RF05). Só resgates são excluídos aqui (RF10); aportes são transações e
 * seguem as regras de Transações.
 */
export function MovimentacoesList({ movimentacoes }: { movimentacoes: Movimentacao[] }) {
  const excluir = useExcluirResgate();

  function handleExcluir(movimentacao: Movimentacao) {
    if (!window.confirm("Excluir este resgate? O valor volta para o guardado.")) return;

    excluir.mutate(movimentacao.id, {
      onSuccess: () => toast.success("Resgate excluído"),
      onError: (error) => toast.error(error.message),
    });
  }

  if (movimentacoes.length === 0) {
    return (
      <p className="text-sm text-ink-muted-text">Nenhum aporte ou resgate nos últimos 12 meses.</p>
    );
  }

  return (
    <ul className="divide-y divide-divider">
      {movimentacoes.map((movimentacao) => {
        const resgate = movimentacao.tipo === "resgate";
        return (
          <li
            key={`${movimentacao.tipo}-${movimentacao.id}`}
            className="flex items-center justify-between gap-3 py-2.5"
          >
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-ink">
                {movimentacao.descricao ?? (resgate ? "Resgate" : "Aporte")}
              </span>
              <span className="block text-xs text-ink-muted-text">
                {formatarDataIso(movimentacao.data)} · {resgate ? "Resgate" : "Aporte"}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <span
                className={
                  resgate
                    ? "text-sm font-semibold text-warn-soft-text"
                    : "text-sm font-semibold text-accent-soft-text"
                }
              >
                {resgate ? "−" : "+"}
                {formatterMoeda.format(movimentacao.valor)}
              </span>
              {resgate && (
                <button
                  type="button"
                  aria-label="Excluir resgate"
                  onClick={() => handleExcluir(movimentacao)}
                  className="alvo-toque rounded-md p-2 text-ink-muted-text hover:bg-muted hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Trash2 className="size-4" />
                </button>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

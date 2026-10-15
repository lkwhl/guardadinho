"use client";

import { X } from "lucide-react";

import type { AlteracaoInput } from "@/lib/schemas/simulador.schema";

export type AlteracaoLocal = AlteracaoInput & { localId: string };

const formatterMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

function formatarMes(mes: string) {
  const [ano, mesNum] = mes.split("-");
  return `${mesNum}/${ano}`;
}

function descricao(
  alteracao: AlteracaoLocal,
  nomesDividas: Map<string, string>,
  nomesFontes: Map<string, string>
): string {
  if (alteracao.tipo === "nova_divida") {
    return `Nova dívida "${alteracao.nome}" — ${formatterMoeda.format(alteracao.valor_parcela)} × ${alteracao.quantidade_parcelas} a partir de ${formatarMes(alteracao.mes_inicio)}`;
  }
  if (alteracao.tipo === "quitacao_divida") {
    const nomeDivida = nomesDividas.get(alteracao.divida_id) ?? "dívida";
    return `Quitação de "${nomeDivida}" a partir de ${formatarMes(alteracao.mes_inicio)}`;
  }
  if (alteracao.tipo === "informar_renda") {
    const nomeFonte = nomesFontes.get(alteracao.fonte_id) ?? "fonte de renda";
    return `Informar renda de "${nomeFonte}" — ${formatterMoeda.format(alteracao.valor)} a partir de ${formatarMes(alteracao.mes_inicio)}`;
  }
  const rotuloTipo = alteracao.tipo_transacao === "receita" ? "Receita" : "Despesa";
  const rotuloRecorrencia =
    alteracao.recorrencia === "unico"
      ? `pontual em ${formatarMes(alteracao.mes_inicio)}`
      : `recorrente a partir de ${formatarMes(alteracao.mes_inicio)}${
          alteracao.mes_fim ? ` até ${formatarMes(alteracao.mes_fim)}` : ""
        }`;
  return `${rotuloTipo} "${alteracao.nome}" — ${formatterMoeda.format(alteracao.valor)} (${rotuloRecorrencia})`;
}

interface AlteracoesListProps {
  alteracoes: AlteracaoLocal[];
  onRemover: (localId: string) => void;
  nomesDividas?: Map<string, string>;
  nomesFontes?: Map<string, string>;
}

export function AlteracoesList({
  alteracoes,
  onRemover,
  nomesDividas = new Map(),
  nomesFontes = new Map(),
}: AlteracoesListProps) {
  if (alteracoes.length === 0) {
    return (
      <p className="text-sm text-ink-muted-text">
        Nenhuma alteração hipotética ainda — adicione uma acima.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {alteracoes.map((alteracao) => (
        <li
          key={alteracao.localId}
          className="flex items-center justify-between gap-3 rounded-[10px] border border-border bg-card-bg px-3 py-2 text-sm"
        >
          <span className="text-ink">{descricao(alteracao, nomesDividas, nomesFontes)}</span>
          <button
            type="button"
            aria-label="Remover alteração"
            onClick={() => onRemover(alteracao.localId)}
            className="alvo-toque shrink-0 rounded-[6px] p-1.5 text-ink-muted hover:bg-muted hover:text-destructive"
          >
            <X className="size-4" />
          </button>
        </li>
      ))}
    </ul>
  );
}

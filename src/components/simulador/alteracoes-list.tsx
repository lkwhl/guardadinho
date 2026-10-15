"use client";

import { X } from "lucide-react";

import { BotaoIcone } from "@/components/ui/app-bar";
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
      <p className="rounded-[14px] border border-dashed border-border-strong px-4 py-5 text-center text-body-m text-text-2">
        Nenhuma alteração hipotética ainda. Adicione uma acima.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {alteracoes.map((alteracao) => (
        <li
          key={alteracao.localId}
          className="flex min-h-14 items-center justify-between gap-2 rounded-[14px] border border-border bg-surface-card py-1 pl-4 pr-1 text-body-m"
        >
          <span className="min-w-0 text-text-1 [overflow-wrap:anywhere]">{descricao(alteracao, nomesDividas, nomesFontes)}</span>
          <BotaoIcone
            rotulo="Remover alteração"
            onClick={() => onRemover(alteracao.localId)}
            className="text-text-3 hover:text-negative"
          >
            <X className="size-5" />
          </BotaoIcone>
        </li>
      ))}
    </ul>
  );
}

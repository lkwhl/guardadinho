"use client";

import { useMemo } from "react";

import { useCategorias } from "@/hooks/use-categorias";
import { useDividas } from "@/hooks/use-dividas";
import { useFontesRenda } from "@/hooks/use-fontes-renda";
import { useRegras } from "@/hooks/use-regras";
import { useTransacoesPorMes } from "@/hooks/use-transacoes";
import type { Lancamento } from "@/lib/lancamentos";
import type { DividaComStatus } from "@/lib/queries/dividas";
import type { Transacao } from "@/lib/schemas/transacao.schema";

function mesesEntre(inicio: string, fim: string) {
  const [anoA, mesA] = inicio.split("-").map(Number);
  const [anoB, mesB] = fim.split("-").map(Number);
  return (anoB - anoA) * 12 + (mesB - mesA);
}

/** Parcela X/Y pela posição do mês desde o início da dívida. */
function numeroParcela(divida: DividaComStatus, transacao: Transacao) {
  const numero = mesesEntre(divida.data_inicio.slice(0, 7), transacao.mes_referencia) + 1;
  return {
    numero: Math.min(Math.max(1, numero), divida.quantidade_parcelas),
    total: divida.quantidade_parcelas,
  };
}

/**
 * Lançamentos de um mês para Início/Transações (spec 038, RF16/RF19/RF31):
 * transações do mês com nome, categoria e origem resolvidos no client a
 * partir de regras, fontes e dívidas — sem endpoint novo (RNF10).
 */
export function useLancamentosDoMes(mes: string) {
  const transacoes = useTransacoesPorMes(mes);
  const categorias = useCategorias();
  const regras = useRegras();
  const fontes = useFontesRenda();
  const dividas = useDividas();

  const lancamentos = useMemo<Lancamento[] | undefined>(() => {
    if (!transacoes.data) return undefined;
    const categoriaPorId = new Map(categorias.data?.map((c) => [c.id, c.nome]));
    const regraPorId = new Map(regras.data?.map((r) => [r.id, r]));
    const fontePorId = new Map(fontes.data?.map((f) => [f.id, f]));
    const dividaPorId = new Map(dividas.data?.map((d) => [d.id, d]));

    return transacoes.data.map((transacao): Lancamento => {
      const categoria_nome = categoriaPorId.get(transacao.categoria_id) ?? "Sem categoria";
      const regra = transacao.recurring_rule_id ? regraPorId.get(transacao.recurring_rule_id) : undefined;
      const fonte = transacao.income_source_id ? fontePorId.get(transacao.income_source_id) : undefined;
      const divida = transacao.divida_id ? (dividaPorId.get(transacao.divida_id) ?? null) : null;

      const origem = transacao.divida_id
        ? "divida"
        : transacao.income_source_id
          ? "fonte"
          : transacao.recurring_rule_id
            ? "regra"
            : "avulsa";

      return {
        transacao,
        nome:
          regra?.nome ?? fonte?.nome ?? divida?.nome ?? transacao.descricao ?? categoria_nome,
        categoria_nome,
        origem,
        variavel: regra?.tipo_valor === "variavel",
        divida,
        parcela: divida ? numeroParcela(divida, transacao) : null,
      };
    });
  }, [transacoes.data, categorias.data, regras.data, fontes.data, dividas.data]);

  return {
    lancamentos,
    isLoading: transacoes.isLoading,
    isError: transacoes.isError,
    refetch: transacoes.refetch,
    atualizadoEm: transacoes.dataUpdatedAt,
  };
}

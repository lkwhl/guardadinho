import type { RecurringRule } from "@/lib/schemas/regra.schema";
import type { Transacao } from "@/lib/schemas/transacao.schema";

export type OrigemValorRegra = "fixo" | "media" | "estimado" | "sem_estimativa";

export interface ValorRegra {
  valor: number | null;
  origem: OrigemValorRegra;
}

/**
 * Valor de uma conta recorrente para as telas do DS (spec 038, RF42/RF47),
 * sem leitura nova (RNF10): fixa → `valor_fixo`; variável → o valor que a
 * projeção gravou no mês atual (`valor_projetado`: média dos 3 últimos
 * pagamentos ou, sem histórico, `valor_estimado` — spec 034), senão o
 * `valor_estimado` da própria regra.
 */
export function valorDaRegra(regra: RecurringRule, transacoesDoMes?: Transacao[]): ValorRegra {
  if (regra.tipo_valor === "fixo") return { valor: regra.valor_fixo, origem: "fixo" };

  const transacao = transacoesDoMes?.find((t) => t.recurring_rule_id === regra.id);
  const projetado = transacao ? (transacao.valor_projetado ?? transacao.valor) : null;

  if (projetado !== null) {
    const doEstimado =
      regra.valor_estimado !== null && Math.abs(projetado - regra.valor_estimado) < 0.005;
    return { valor: projetado, origem: doEstimado ? "estimado" : "media" };
  }
  if (regra.valor_estimado !== null) return { valor: regra.valor_estimado, origem: "estimado" };
  return { valor: null, origem: "sem_estimativa" };
}

export const SUFIXO_ORIGEM: Record<OrigemValorRegra, string> = {
  fixo: "fixo",
  media: "média de 3 meses",
  estimado: "estimado",
  sem_estimativa: "sem estimativa",
};

export const DESCRICAO_ORIGEM: Record<OrigemValorRegra, string> = {
  fixo: "valor fixo por mês",
  media: "média dos últimos 3 pagamentos",
  estimado: "valor estimado, até o primeiro pagamento",
  sem_estimativa: "sem estimativa até o primeiro pagamento",
};

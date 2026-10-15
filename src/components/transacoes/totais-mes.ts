import { valorLancamento, type Lancamento } from "@/lib/lancamentos";
import type { MesDashboard } from "@/lib/queries/dashboard";

export interface TotaisMes {
  receita: number;
  despesa: number;
  sobra: number;
  aPagar: number;
  dividas: number;
}

/**
 * Totais do mês lidos do resumo (ADR-118 do PRD): passado usa o realizado;
 * atual e futuro, o previsto.
 */
export function totaisDoResumo(mes: MesDashboard): TotaisMes {
  const passado = mes.periodo === "passado";
  return {
    receita: passado ? mes.receita_realizada : mes.receita_prevista,
    despesa: passado ? mes.despesa_realizada : mes.despesa_prevista,
    sobra: passado ? mes.sobra_realizada : mes.sobra_prevista,
    aPagar: mes.despesa_a_pagar,
    dividas: mes.despesa_dividas,
  };
}

/**
 * Mesmos totais calculados sobre os lançamentos do mês já em cache — mesma
 * regra do resumo (`resumirMes`), para a tela refletir na hora as ações
 * otimistas (spec 038, RF24) antes do resumo ser revalidado.
 */
export function totaisDosLancamentos(
  lancamentos: Lancamento[],
  periodo: MesDashboard["periodo"]
): TotaisMes {
  const considerados =
    periodo === "passado" ? lancamentos.filter((l) => l.transacao.pago) : lancamentos;
  const soma = (lista: Lancamento[]) =>
    lista.reduce((total, l) => total + valorLancamento(l.transacao), 0);
  const receitas = considerados.filter((l) => l.transacao.tipo === "receita");
  const despesas = considerados.filter((l) => l.transacao.tipo === "despesa");
  const todasDespesas = lancamentos.filter((l) => l.transacao.tipo === "despesa");
  const receita = soma(receitas);
  const despesa = soma(despesas);
  return {
    receita,
    despesa,
    sobra: receita - despesa,
    aPagar: soma(todasDespesas.filter((l) => !l.transacao.pago)),
    dividas: soma(todasDespesas.filter((l) => l.transacao.divida_id !== null)),
  };
}

import { listarCategorias } from "@/lib/queries/categorias";
import { listarDividasComStatus } from "@/lib/queries/dividas";
import type { DespesaCategoria } from "@/lib/queries/projecao";
import { createClient } from "@/lib/supabase/server";
import { gerarMesesReferencia, mesAtualSaoPaulo, mesesAnteriores } from "@/lib/utils";

/** Meses antes e depois do mês atual cobertos pelo dashboard (spec 033). */
const MESES_JANELA = 12;
/** Limite de linhas por requisição do PostgREST/Supabase. */
const TAMANHO_PAGINA = 1000;

export type PeriodoMes = "passado" | "atual" | "futuro";

/**
 * Totais de um mês do dashboard (spec 033). "Realizado" considera só
 * `pago = true`; "previsto" considera pagas e não pagas. Receita usa
 * `valor_liquido ?? valor` (histórico preservado); despesa inclui dívidas,
 * contas recorrentes e avulsas (ADR-002).
 */
export interface MesDashboard {
  mes_referencia: string;
  periodo: PeriodoMes;
  receita_realizada: number;
  despesa_realizada: number;
  sobra_realizada: number;
  receita_prevista: number;
  despesa_prevista: number;
  sobra_prevista: number;
  despesa_a_pagar: number;
  despesa_dividas: number;
  /** Sem transações confirmadas (passado) ou sem nenhuma transação (atual/futuro). */
  sem_dados: boolean;
}

export interface ResumoDashboard {
  mes_atual: string;
  /** 25 meses ordenados: 12 passados, o atual e 12 futuros. */
  meses: MesDashboard[];
  proximos_12: { despesa_prevista: number; meses_sem_projecao: number };
  distribuicao: {
    mes_atual: DespesaCategoria[];
    proximos_12: DespesaCategoria[];
    ultimos_12: DespesaCategoria[];
  };
  dividas: { quitadas: number; montante_quitado: number };
}

interface LinhaTransacao {
  mes_referencia: string;
  categoria_id: string;
  divida_id: string | null;
  valor: number;
  valor_liquido: number | null;
  tipo: "receita" | "despesa";
  pago: boolean;
}

async function buscarTransacoesEntre(
  mesInicial: string,
  mesFinal: string
): Promise<LinhaTransacao[]> {
  const supabase = await createClient();
  const linhas: LinhaTransacao[] = [];

  for (let inicio = 0; ; inicio += TAMANHO_PAGINA) {
    const { data, error } = await supabase
      .from("transactions")
      .select("mes_referencia, categoria_id, divida_id, valor, valor_liquido, tipo, pago")
      .gte("mes_referencia", mesInicial)
      .lte("mes_referencia", mesFinal)
      .order("id", { ascending: true })
      .range(inicio, inicio + TAMANHO_PAGINA - 1);

    if (error) throw error;
    linhas.push(...((data ?? []) as LinhaTransacao[]));
    if (!data || data.length < TAMANHO_PAGINA) return linhas;
  }
}

function valorReceita(linha: LinhaTransacao): number {
  return linha.valor_liquido ?? linha.valor;
}

function somar(linhas: LinhaTransacao[], valor: (l: LinhaTransacao) => number): number {
  return linhas.reduce((soma, linha) => soma + valor(linha), 0);
}

function resumirMes(
  mes: string,
  periodo: PeriodoMes,
  linhasDoMes: LinhaTransacao[]
): MesDashboard {
  const receitas = linhasDoMes.filter((l) => l.tipo === "receita");
  const despesas = linhasDoMes.filter((l) => l.tipo === "despesa");
  const receitasPagas = receitas.filter((l) => l.pago);
  const despesasPagas = despesas.filter((l) => l.pago);

  const receita_realizada = somar(receitasPagas, valorReceita);
  const despesa_realizada = somar(despesasPagas, (l) => l.valor);
  const receita_prevista = somar(receitas, valorReceita);
  const despesa_prevista = somar(despesas, (l) => l.valor);

  return {
    mes_referencia: mes,
    periodo,
    receita_realizada,
    despesa_realizada,
    sobra_realizada: receita_realizada - despesa_realizada,
    receita_prevista,
    despesa_prevista,
    sobra_prevista: receita_prevista - despesa_prevista,
    despesa_a_pagar: despesa_prevista - despesa_realizada,
    despesa_dividas: somar(
      despesas.filter((l) => l.divida_id !== null),
      (l) => l.valor
    ),
    sem_dados:
      periodo === "passado"
        ? receitasPagas.length + despesasPagas.length === 0
        : linhasDoMes.length === 0,
  };
}

function distribuirPorCategoria(
  despesas: LinhaTransacao[],
  nomePorCategoria: Map<string, string>
): DespesaCategoria[] {
  const totalPorCategoria = new Map<string, number>();
  for (const linha of despesas) {
    totalPorCategoria.set(
      linha.categoria_id,
      (totalPorCategoria.get(linha.categoria_id) ?? 0) + linha.valor
    );
  }

  const total = somar(despesas, (l) => l.valor);
  return [...totalPorCategoria.entries()]
    .map(([categoria_id, valor]) => ({
      categoria_id,
      categoria_nome: nomePorCategoria.get(categoria_id) ?? "Sem categoria",
      valor,
      percentual: total > 0 ? valor / total : 0,
    }))
    .sort((a, b) => b.valor - a.valor);
}

/**
 * Dados do dashboard essencial (spec 033, ADR-001): uma leitura de
 * `transactions` cobrindo 12 meses anteriores + mês atual + 12 seguintes,
 * agregada em memória. Passado conta só o realizado (ADR-003); o ajuste de
 * parcelas da spec 032 entra só nos indicadores de dívidas (ADR-005).
 */
export async function buscarResumoDashboard(): Promise<ResumoDashboard> {
  const mesAtual = mesAtualSaoPaulo();
  const mesesPassados = mesesAnteriores(mesAtual, MESES_JANELA).reverse();
  const mesesFuturos = gerarMesesReferencia(mesAtual, MESES_JANELA + 1).slice(1);

  const [linhas, categorias, dividas] = await Promise.all([
    buscarTransacoesEntre(mesesPassados[0], mesesFuturos.at(-1)!),
    listarCategorias(),
    listarDividasComStatus(),
  ]);
  const nomePorCategoria = new Map(categorias.map((c) => [c.id, c.nome]));

  const linhasPorMes = new Map<string, LinhaTransacao[]>();
  for (const linha of linhas) {
    const doMes = linhasPorMes.get(linha.mes_referencia) ?? [];
    doMes.push(linha);
    linhasPorMes.set(linha.mes_referencia, doMes);
  }
  const doMes = (mes: string) => linhasPorMes.get(mes) ?? [];

  const meses: MesDashboard[] = [
    ...mesesPassados.map((mes) => resumirMes(mes, "passado", doMes(mes))),
    resumirMes(mesAtual, "atual", doMes(mesAtual)),
    ...mesesFuturos.map((mes) => resumirMes(mes, "futuro", doMes(mes))),
  ];
  const futuros = meses.filter((m) => m.periodo === "futuro");

  const despesas = (lista: string[], soPagas: boolean) =>
    lista.flatMap(doMes).filter((l) => l.tipo === "despesa" && (!soPagas || l.pago));

  return {
    mes_atual: mesAtual,
    meses,
    proximos_12: {
      despesa_prevista: futuros.reduce((soma, m) => soma + m.despesa_prevista, 0),
      meses_sem_projecao: futuros.filter((m) => m.sem_dados).length,
    },
    distribuicao: {
      mes_atual: distribuirPorCategoria(despesas([mesAtual], true), nomePorCategoria),
      proximos_12: distribuirPorCategoria(despesas(mesesFuturos, false), nomePorCategoria),
      ultimos_12: distribuirPorCategoria(despesas(mesesPassados, true), nomePorCategoria),
    },
    dividas: {
      quitadas: dividas.filter((d) => d.quitada).length,
      montante_quitado: dividas.reduce(
        (soma, d) => soma + d.parcelas_pagas * d.valor_parcela,
        0
      ),
    },
  };
}

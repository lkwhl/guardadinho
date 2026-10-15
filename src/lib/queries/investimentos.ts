import { differenceInCalendarDays } from "date-fns";
import { z } from "zod";

import { listarCategorias } from "@/lib/queries/categorias";
import { listarDividas } from "@/lib/queries/dividas";
import { listarRegras } from "@/lib/queries/regras";
import {
  ConfiguracaoInvestimentosSchema,
  ResgateSchema,
  type ConfiguracaoInvestimentos,
  type Resgate,
} from "@/lib/schemas/investimento.schema";
import { createClient } from "@/lib/supabase/server";
import {
  adicionarDias,
  construirDataNoMes,
  gerarMesesReferencia,
  hojeSaoPaulo,
  mesesAnteriores,
} from "@/lib/utils";

/** Meses seguintes ao atual cobertos pela reserva mínima (spec 037, ADR-005). */
const MESES_RESERVA = 6;
/** Ciclos da verba exibidos: o atual + 11 (spec 037, RF17). */
const QUANTIDADE_CICLOS = 12;
/** Janela da lista de aportes/resgates (spec 037, RF05). */
const MESES_MOVIMENTACOES = 12;
/** Limite de linhas por requisição do PostgREST/Supabase. */
const TAMANHO_PAGINA = 1000;

const CONFIGURACAO_PADRAO: ConfiguracaoInvestimentos = {
  saldo_inicial: 0,
  meta_valor: null,
  verba_mensal: null,
  dia_inicio_ciclo: 1,
};

export interface Movimentacao {
  id: string;
  tipo: "aporte" | "resgate";
  data: string;
  descricao: string | null;
  valor: number;
}

export interface ItemReserva {
  origem: "regra" | "divida";
  id: string;
  nome: string;
  valor: number;
}

export interface CicloVerba {
  /** "YYYY-MM-DD", inclusivo. */
  inicio: string;
  /** "YYYY-MM-DD", inclusivo — véspera do início do próximo ciclo. */
  fim: string;
  atual: boolean;
  dias: number;
  dias_restantes: number;
  receita: number;
  contas: number;
  verba: number;
  por_dia: number;
  sobra_para_guardar: number;
}

export interface ResumoInvestimentos {
  hoje: string;
  tem_categoria_investimento: boolean;
  guardado: { total: number; saldo_inicial: number; aportes: number; resgates: number };
  movimentacoes: Movimentacao[];
  /** `null` sem contas/dívidas essenciais (RF13). */
  reserva: {
    valor: number;
    /** `null` quando a reserva soma zero (sem projeção). */
    percentual: number | null;
    falta: number;
    meses_sem_projecao: number;
    primeiro_mes: string;
    ultimo_mes: string;
    itens: ItemReserva[];
  } | null;
  /** `null` sem meta configurada (RF15). */
  meta: { valor: number; percentual: number; falta: number } | null;
  configuracao: ConfiguracaoInvestimentos;
  /** Vazio sem verba configurada (RF20). */
  ciclos: CicloVerba[];
  total_sobra_12_ciclos: number;
}

interface LinhaTransacao {
  id: string;
  categoria_id: string;
  recurring_rule_id: string | null;
  divida_id: string | null;
  data: string;
  mes_referencia: string;
  valor: number;
  valor_liquido: number | null;
  tipo: "receita" | "despesa";
  pago: boolean;
  descricao: string | null;
}

const COLUNAS_TRANSACAO =
  "id, categoria_id, recurring_rule_id, divida_id, data, mes_referencia, valor, valor_liquido, tipo, pago, descricao";

function consultaTransacoes(supabase: Awaited<ReturnType<typeof createClient>>) {
  return supabase.from("transactions").select(COLUNAS_TRANSACAO);
}

type ConsultaTransacoes = ReturnType<typeof consultaTransacoes>;

/** Lê todas as transações do filtro, paginando (PostgREST devolve no máximo 1000). */
async function buscarTransacoes(
  filtro: (query: ConsultaTransacoes) => ConsultaTransacoes
): Promise<LinhaTransacao[]> {
  const supabase = await createClient();
  const linhas: LinhaTransacao[] = [];

  for (let inicio = 0; ; inicio += TAMANHO_PAGINA) {
    const { data, error } = await filtro(consultaTransacoes(supabase))
      .order("id", { ascending: true })
      .range(inicio, inicio + TAMANHO_PAGINA - 1);

    if (error) throw error;
    linhas.push(...((data ?? []) as LinhaTransacao[]));
    if (!data || data.length < TAMANHO_PAGINA) return linhas;
  }
}

export async function buscarConfiguracaoInvestimentos(): Promise<ConfiguracaoInvestimentos> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("configuracao_reserva")
    .select("saldo_inicial, meta_valor, verba_mensal, dia_inicio_ciclo")
    .maybeSingle();

  if (error) throw error;
  return data ? ConfiguracaoInvestimentosSchema.parse(data) : CONFIGURACAO_PADRAO;
}

async function listarResgates(): Promise<Resgate[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resgates_investimento")
    .select("id, data, valor, descricao, created_at")
    .order("data", { ascending: false });

  if (error) throw error;
  return z.array(ResgateSchema).parse(data);
}

async function idsCategoriasInvestimento(): Promise<string[]> {
  return (await listarCategorias())
    .filter((categoria) => categoria.tipo === "despesa" && categoria.subtipo === "investimento")
    .map((categoria) => categoria.id);
}

/** Aporte = despesa paga com categoria de subtipo `investimento` (ADR-001). */
async function listarAportes(categoriaIds: string[]): Promise<LinhaTransacao[]> {
  if (categoriaIds.length === 0) return [];
  return buscarTransacoes((query) =>
    query.eq("tipo", "despesa").eq("pago", true).in("categoria_id", categoriaIds)
  );
}

function somar<T>(itens: T[], valor: (item: T) => number): number {
  return itens.reduce((soma, item) => soma + valor(item), 0);
}

/** Guardado = saldo inicial + aportes pagos − resgates (spec 037, RF04). */
export async function calcularGuardado(): Promise<number> {
  const [configuracao, categoriaIds, resgates] = await Promise.all([
    buscarConfiguracaoInvestimentos(),
    idsCategoriasInvestimento(),
    listarResgates(),
  ]);
  const aportes = await listarAportes(categoriaIds);

  return (
    configuracao.saldo_inicial +
    somar(aportes, (a) => a.valor) -
    somar(resgates, (r) => r.valor)
  );
}

function diasEntre(inicio: string, fimExclusivo: string): number {
  const paraDate = (iso: string) => {
    const [ano, mes, dia] = iso.split("-").map(Number);
    return new Date(ano, mes - 1, dia);
  };
  return differenceInCalendarDays(paraDate(fimExclusivo), paraDate(inicio));
}

/**
 * Inícios dos ciclos da verba (spec 037, ADR-007): o ciclo vai do
 * `dia_inicio_ciclo` de um mês até a véspera do mesmo dia no mês seguinte;
 * dias inexistentes (29–31) usam o último dia do mês. Retorna
 * QUANTIDADE_CICLOS + 1 datas: a última é o fim exclusivo do último ciclo.
 */
function iniciosDosCiclos(hoje: string, dia: number): string[] {
  const mesAtual = hoje.slice(0, 7);
  const mesInicial =
    construirDataNoMes(mesAtual, dia) <= hoje ? mesAtual : mesesAnteriores(mesAtual, 1)[0];
  return gerarMesesReferencia(mesInicial, QUANTIDADE_CICLOS + 1).map((mes) =>
    construirDataNoMes(mes, dia)
  );
}

function calcularCiclos(
  hoje: string,
  configuracao: ConfiguracaoInvestimentos,
  linhas: LinhaTransacao[],
  categoriasInvestimento: Set<string>
): CicloVerba[] {
  const verba = configuracao.verba_mensal ?? 0;
  const inicios = iniciosDosCiclos(hoje, configuracao.dia_inicio_ciclo);

  return inicios.slice(0, -1).map((inicio, i) => {
    const fimExclusivo = inicios[i + 1];
    const doCiclo = linhas.filter((l) => l.data >= inicio && l.data < fimExclusivo);
    // Mesma definição de receita do dashboard (spec 033/034).
    const receita = somar(
      doCiclo.filter((l) => l.tipo === "receita"),
      (l) => l.valor_liquido ?? l.valor
    );
    // Só regras e dívidas; avulsas ficam na verba e aportes não reduzem a
    // sobra (ADR-006).
    const contas = somar(
      doCiclo.filter(
        (l) =>
          l.tipo === "despesa" &&
          (l.recurring_rule_id !== null || l.divida_id !== null) &&
          !categoriasInvestimento.has(l.categoria_id)
      ),
      (l) => l.valor
    );
    const atual = i === 0;
    const dias = diasEntre(inicio, fimExclusivo);
    const diasRestantes = atual ? Math.max(1, diasEntre(hoje, fimExclusivo)) : dias;

    return {
      inicio,
      fim: adicionarDias(fimExclusivo, -1),
      atual,
      dias,
      dias_restantes: diasRestantes,
      receita,
      contas,
      verba,
      por_dia: verba / diasRestantes,
      sobra_para_guardar: receita - contas - verba,
    };
  });
}

/**
 * Dados da página Investimentos (spec 037): guardado, movimentações, reserva
 * mínima (6 meses seguintes de despesas essenciais), meta e ciclos da verba,
 * agregados em memória a partir de `transactions`.
 */
export async function buscarResumoInvestimentos(): Promise<ResumoInvestimentos> {
  const hoje = hojeSaoPaulo();
  const mesAtual = hoje.slice(0, 7);
  const mesesReserva = gerarMesesReferencia(mesAtual, MESES_RESERVA + 1).slice(1);
  const inicioMovimentacoes = `${mesesAnteriores(mesAtual, MESES_MOVIMENTACOES - 1).at(-1) ?? mesAtual}-01`;

  const [configuracao, categoriaIds, resgates, regras, dividas, linhasReserva] =
    await Promise.all([
      buscarConfiguracaoInvestimentos(),
      idsCategoriasInvestimento(),
      listarResgates(),
      listarRegras(),
      listarDividas(),
      buscarTransacoes((query) =>
        query
          .gte("mes_referencia", mesesReserva[0])
          .lte("mes_referencia", mesesReserva.at(-1)!)
      ),
    ]);
  const categoriasInvestimento = new Set(categoriaIds);

  const temVerba = configuracao.verba_mensal !== null && configuracao.verba_mensal > 0;
  const inicios = temVerba ? iniciosDosCiclos(hoje, configuracao.dia_inicio_ciclo) : [];
  const [aportes, linhasCiclos] = await Promise.all([
    listarAportes(categoriaIds),
    temVerba
      ? buscarTransacoes((query) => query.gte("data", inicios[0]).lt("data", inicios.at(-1)!))
      : Promise.resolve([]),
  ]);

  // Guardado e movimentações.
  const totalAportes = somar(aportes, (a) => a.valor);
  const totalResgates = somar(resgates, (r) => r.valor);
  const guardado = configuracao.saldo_inicial + totalAportes - totalResgates;

  const nomeRegra = new Map(regras.map((r) => [r.id, r.nome]));
  const movimentacoes: Movimentacao[] = [
    ...aportes.map((a) => ({
      id: a.id,
      tipo: "aporte" as const,
      data: a.data,
      descricao:
        a.descricao ?? (a.recurring_rule_id ? (nomeRegra.get(a.recurring_rule_id) ?? null) : null),
      valor: a.valor,
    })),
    ...resgates.map((r) => ({
      id: r.id,
      tipo: "resgate" as const,
      data: r.data,
      descricao: r.descricao,
      valor: r.valor,
    })),
  ]
    .filter((m) => m.data >= inicioMovimentacoes)
    .sort((a, b) => b.data.localeCompare(a.data));

  // Reserva mínima: Σ despesas essenciais previstas nos 6 meses seguintes.
  const regrasEssenciais = regras.filter((r) => r.essencial);
  const dividasEssenciais = dividas.filter((d) => d.essencial);
  let reserva: ResumoInvestimentos["reserva"] = null;
  if (regrasEssenciais.length + dividasEssenciais.length > 0) {
    const despesas = linhasReserva.filter((l) => l.tipo === "despesa");
    const itens: ItemReserva[] = [
      ...regrasEssenciais.map((r) => ({
        origem: "regra" as const,
        id: r.id,
        nome: r.nome,
        valor: somar(
          despesas.filter((l) => l.recurring_rule_id === r.id),
          (l) => l.valor
        ),
      })),
      ...dividasEssenciais.map((d) => ({
        origem: "divida" as const,
        id: d.id,
        nome: d.nome,
        valor: somar(
          despesas.filter((l) => l.divida_id === d.id),
          (l) => l.valor
        ),
      })),
    ].sort((a, b) => b.valor - a.valor);
    const valor = somar(itens, (i) => i.valor);
    const mesesComDados = new Set(linhasReserva.map((l) => l.mes_referencia));

    reserva = {
      valor,
      percentual: valor > 0 ? guardado / valor : null,
      falta: Math.max(0, valor - guardado),
      meses_sem_projecao: mesesReserva.filter((mes) => !mesesComDados.has(mes)).length,
      primeiro_mes: mesesReserva[0],
      ultimo_mes: mesesReserva.at(-1)!,
      itens,
    };
  }

  const meta =
    configuracao.meta_valor !== null && configuracao.meta_valor > 0
      ? {
          valor: configuracao.meta_valor,
          percentual: guardado / configuracao.meta_valor,
          falta: Math.max(0, configuracao.meta_valor - guardado),
        }
      : null;

  const ciclos = temVerba
    ? calcularCiclos(hoje, configuracao, linhasCiclos, categoriasInvestimento)
    : [];

  return {
    hoje,
    tem_categoria_investimento: categoriaIds.length > 0,
    guardado: {
      total: guardado,
      saldo_inicial: configuracao.saldo_inicial,
      aportes: totalAportes,
      resgates: totalResgates,
    },
    movimentacoes,
    reserva,
    meta,
    configuracao,
    ciclos,
    total_sobra_12_ciclos: somar(ciclos, (c) => c.sobra_para_guardar),
  };
}

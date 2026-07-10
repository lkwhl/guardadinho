import { listarCategorias } from "@/lib/queries/categorias";
import { listarFontesRenda } from "@/lib/queries/fontes-renda";
import { listarRegras } from "@/lib/queries/regras";
import { createClient } from "@/lib/supabase/server";
import {
  adicionarDias,
  gerarMesesReferencia,
  hojeSaoPaulo,
  mesAtualSaoPaulo,
  mesesAnteriores,
} from "@/lib/utils";
import type { SupabaseClient } from "@supabase/supabase-js";

const N_MESES_MEDIA_MOVEL = 3;

export interface DespesaCategoria {
  categoria_id: string;
  categoria_nome: string;
  valor: number;
  percentual: number;
}

export interface SaldoMensal {
  mes_referencia: string;
  receita: number;
  despesa: number;
  saldo: number;
  carga_tributaria_percentual: number | null;
  despesas_fixas: number;
  despesas_variaveis: number;
  despesas_por_categoria: DespesaCategoria[];
  taxa_poupanca_percentual: number | null;
  concentracao_renda_percentual: number | null;
  percentual_confirmado: number | null;
}

export interface VariacaoCategoria {
  categoria_id: string;
  categoria_nome: string;
  valor_atual: number;
  media_movel: number | null;
  variacao_percentual: number | null;
}

export interface DivergenciaOrigem {
  origem_id: string;
  origem_tipo: "recurring_rule" | "income_source";
  nome: string;
  divergencia_percentual_media: number;
}

export interface AcumuladoAno {
  ano: string;
  receita: number;
  despesa: number;
  saldo: number;
}

export interface ResumoMensal {
  saldo_por_mes: SaldoMensal[];
  variacao_por_categoria: VariacaoCategoria[];
  divergencias: DivergenciaOrigem[];
  acumulado_ano: AcumuladoAno;
}

interface LinhaTransacao {
  mes_referencia: string;
  categoria_id: string;
  recurring_rule_id: string | null;
  income_source_id: string | null;
  valor: number;
  valor_liquido: number | null;
  tipo: "receita" | "despesa";
  pago: boolean;
}

/**
 * Saldo projetado por mês (receita líquida − despesas) e variação de
 * gastos por categoria no mês inicial vs a média móvel dos 3 meses reais
 * anteriores a ele (RF16/RF17, spec 005), mais os indicadores de leitura
 * complementares da spec 007 (carga tributária, composição de despesas,
 * taxa de poupança, concentração de renda, confiabilidade da projeção,
 * divergência estimativa vs. real e acumulado do ano) — todos derivados
 * das mesmas `transactions` já materializadas, sem recalcular a lógica de
 * projeção (skill `projecao-financeira`: materializar e exibir são
 * responsabilidades separadas).
 */
export async function buscarResumoMensal(
  mesInicial: string,
  meses: number
): Promise<ResumoMensal> {
  const supabase = await createClient();
  const mesesHorizonte = gerarMesesReferencia(mesInicial, meses);
  const mesesHistorico = mesesAnteriores(mesInicial, N_MESES_MEDIA_MOVEL);

  const { data: linhasHorizonte, error: erroHorizonte } = await supabase
    .from("transactions")
    .select(
      "mes_referencia, categoria_id, recurring_rule_id, income_source_id, valor, valor_liquido, tipo, pago"
    )
    .in("mes_referencia", mesesHorizonte);

  if (erroHorizonte) throw erroHorizonte;

  const { data: linhasHistorico, error: erroHistorico } = await supabase
    .from("transactions")
    .select(
      "mes_referencia, categoria_id, recurring_rule_id, income_source_id, valor, valor_liquido, tipo, pago"
    )
    .in("mes_referencia", mesesHistorico)
    .eq("pago", true)
    .eq("tipo", "despesa");

  if (erroHistorico) throw erroHistorico;

  const [categorias, regras] = await Promise.all([listarCategorias(), listarRegras()]);
  const nomePorCategoria = new Map(categorias.map((c) => [c.id, c.nome]));
  const tipoValorPorRegra = new Map(regras.map((r) => [r.id, r.tipo_valor]));

  const saldo_por_mes: SaldoMensal[] = mesesHorizonte.map((mes) => {
    const linhasDoMes = (linhasHorizonte ?? []).filter(
      (linha: LinhaTransacao) => linha.mes_referencia === mes
    );
    const linhasReceita = linhasDoMes.filter((l) => l.tipo === "receita");
    const linhasDespesa = linhasDoMes.filter((l) => l.tipo === "despesa");

    const receitaBruta = linhasReceita.reduce((soma, l) => soma + l.valor, 0);
    const receitaLiquida = linhasReceita.reduce(
      (soma, l) => soma + (l.valor_liquido ?? l.valor),
      0
    );
    const despesaTotal = linhasDespesa.reduce((soma, l) => soma + l.valor, 0);
    const saldo = receitaLiquida - despesaTotal;

    const despesas_fixas = linhasDespesa
      .filter(
        (l) => l.recurring_rule_id !== null && tipoValorPorRegra.get(l.recurring_rule_id) === "fixo"
      )
      .reduce((soma, l) => soma + l.valor, 0);
    const despesas_variaveis = despesaTotal - despesas_fixas;

    const despesasPorCategoriaMap = new Map<string, number>();
    for (const linha of linhasDespesa) {
      despesasPorCategoriaMap.set(
        linha.categoria_id,
        (despesasPorCategoriaMap.get(linha.categoria_id) ?? 0) + linha.valor
      );
    }
    const despesas_por_categoria: DespesaCategoria[] = Array.from(
      despesasPorCategoriaMap.entries()
    ).map(([categoriaId, valor]) => ({
      categoria_id: categoriaId,
      categoria_nome: nomePorCategoria.get(categoriaId) ?? "—",
      valor,
      percentual: despesaTotal > 0 ? valor / despesaTotal : 0,
    }));

    const receitaPorFonteMap = new Map<string, number>();
    for (const linha of linhasReceita) {
      const chave = linha.income_source_id ?? "__cenario__";
      receitaPorFonteMap.set(chave, (receitaPorFonteMap.get(chave) ?? 0) + linha.valor);
    }
    const maiorFonte = Math.max(0, ...receitaPorFonteMap.values());

    const totalTransacoesMes = linhasDoMes.length;
    const confirmadasMes = linhasDoMes.filter((l) => l.pago).length;

    return {
      mes_referencia: mes,
      receita: receitaLiquida,
      despesa: despesaTotal,
      saldo,
      carga_tributaria_percentual:
        receitaBruta > 0 ? (receitaBruta - receitaLiquida) / receitaBruta : null,
      despesas_fixas,
      despesas_variaveis,
      despesas_por_categoria,
      taxa_poupanca_percentual: receitaLiquida !== 0 ? saldo / receitaLiquida : null,
      concentracao_renda_percentual: receitaBruta > 0 ? maiorFonte / receitaBruta : null,
      percentual_confirmado: totalTransacoesMes > 0 ? confirmadasMes / totalTransacoesMes : null,
    };
  });

  const despesasMesInicial = (linhasHorizonte ?? []).filter(
    (linha: LinhaTransacao) => linha.mes_referencia === mesInicial && linha.tipo === "despesa"
  );

  const categoriasComGasto = new Set(despesasMesInicial.map((l) => l.categoria_id));

  const variacao_por_categoria: VariacaoCategoria[] = Array.from(categoriasComGasto).map(
    (categoriaId) => {
      const valorAtual = despesasMesInicial
        .filter((l) => l.categoria_id === categoriaId)
        .reduce((soma, l) => soma + l.valor, 0);

      const valoresHistoricos = (linhasHistorico ?? []).filter(
        (l: LinhaTransacao) => l.categoria_id === categoriaId
      );
      const mediaMovel =
        valoresHistoricos.length > 0
          ? valoresHistoricos.reduce((soma, l) => soma + l.valor, 0) /
            N_MESES_MEDIA_MOVEL
          : null;

      return {
        categoria_id: categoriaId,
        categoria_nome: nomePorCategoria.get(categoriaId) ?? "—",
        valor_atual: valorAtual,
        media_movel: mediaMovel,
        variacao_percentual:
          mediaMovel !== null && mediaMovel > 0
            ? (valorAtual - mediaMovel) / mediaMovel
            : null,
      };
    }
  );

  const [divergencias, acumulado_ano] = await Promise.all([
    buscarDivergenciasPorOrigem(supabase),
    buscarAcumuladoAno(supabase),
  ]);

  return { saldo_por_mes, variacao_por_categoria, divergencias, acumulado_ano };
}

interface LinhaDivergencia {
  recurring_rule_id: string | null;
  income_source_id: string | null;
  valor: number;
  valor_projetado: number | null;
}

/**
 * Divergência percentual média entre o valor confirmado (`pago = true`) e
 * o `valor_projetado` original, por regra/fonte de tipo variável (RF10,
 * spec 007). Regras/fontes sem nenhuma transação confirmada com
 * `valor_projetado` registrado ficam de fora (RF11) — inclui transações
 * materializadas antes da coluna existir (`valor_projetado = null`).
 */
async function buscarDivergenciasPorOrigem(
  supabase: SupabaseClient
): Promise<DivergenciaOrigem[]> {
  const { data, error } = await supabase
    .from("transactions")
    .select("recurring_rule_id, income_source_id, valor, valor_projetado")
    .eq("pago", true)
    .not("valor_projetado", "is", null);

  if (error) throw error;

  const linhas = (data ?? []) as LinhaDivergencia[];
  if (linhas.length === 0) return [];

  const [regras, fontes] = await Promise.all([listarRegras(), listarFontesRenda()]);
  const nomePorRegra = new Map(regras.map((r) => [r.id, r.nome]));
  const nomePorFonte = new Map(fontes.map((f) => [f.id, f.nome]));

  const acumuladoPorOrigem = new Map<
    string,
    { origem_id: string; origem_tipo: "recurring_rule" | "income_source"; nome: string; divergencias: number[] }
  >();

  for (const linha of linhas) {
    if (!linha.valor_projetado) continue;

    const origemTipo: "recurring_rule" | "income_source" | null = linha.recurring_rule_id
      ? "recurring_rule"
      : linha.income_source_id
        ? "income_source"
        : null;
    if (!origemTipo) continue;

    const origemId = (linha.recurring_rule_id ?? linha.income_source_id)!;
    const nome =
      origemTipo === "recurring_rule" ? nomePorRegra.get(origemId) : nomePorFonte.get(origemId);
    if (!nome) continue;

    const chave = `${origemTipo}:${origemId}`;
    const divergenciaPercentual = (linha.valor - linha.valor_projetado) / linha.valor_projetado;
    const existente = acumuladoPorOrigem.get(chave) ?? {
      origem_id: origemId,
      origem_tipo: origemTipo,
      nome,
      divergencias: [] as number[],
    };
    existente.divergencias.push(divergenciaPercentual);
    acumuladoPorOrigem.set(chave, existente);
  }

  return Array.from(acumuladoPorOrigem.values()).map((item) => ({
    origem_id: item.origem_id,
    origem_tipo: item.origem_tipo,
    nome: item.nome,
    divergencia_percentual_media:
      item.divergencias.reduce((soma, v) => soma + v, 0) / item.divergencias.length,
  }));
}

/**
 * Acumulado do ano corrente (RF12, spec 007): receita líquida, despesa e
 * saldo somados desde janeiro, considerando só transações reais
 * confirmadas (`pago = true`) — retrospecto, não se mistura com o
 * horizonte de projeção futura exibido no resto do dashboard.
 */
async function buscarAcumuladoAno(supabase: SupabaseClient): Promise<AcumuladoAno> {
  const ano = mesAtualSaoPaulo().slice(0, 4);

  const { data, error } = await supabase
    .from("transactions")
    .select("valor, valor_liquido, tipo")
    .eq("pago", true)
    .gte("mes_referencia", `${ano}-01`)
    .lte("mes_referencia", `${ano}-12`);

  if (error) throw error;

  const linhas = (data ?? []) as { valor: number; valor_liquido: number | null; tipo: "receita" | "despesa" }[];
  const receita = linhas
    .filter((l) => l.tipo === "receita")
    .reduce((soma, l) => soma + (l.valor_liquido ?? l.valor), 0);
  const despesa = linhas
    .filter((l) => l.tipo === "despesa")
    .reduce((soma, l) => soma + l.valor, 0);

  return { ano, receita, despesa, saldo: receita - despesa };
}

export interface ComprometidoLivreMes {
  mes_referencia: string;
  comprometido: number;
  livre: number;
  percentual_comprometido: number | null;
}

export interface ReservaProjetadaHorizonte {
  horizonte_meses: number;
  valor: number;
  mes_final: string;
}

export interface ReservaResultado {
  meta_percentual: number;
  projetada: ReservaProjetadaHorizonte[];
  real_acumulada: number;
}

export interface FluxoCaixaDia {
  data: string;
  saldo_projetado: number;
  negativo: boolean;
}

const HORIZONTES_RESERVA = [3, 6, 12];

/**
 * "Comprometido" (despesas fixas + parcelas de dívidas ativas) e "livre"
 * (receita líquida − comprometido) por mês (RF02-RF04, spec 010) — despesas
 * variáveis ficam de fora (ADR-002, spec 010: são estimativa, não
 * compromisso certo).
 */
export async function calcularComprometidoLivre(
  mesInicial: string,
  meses: number
): Promise<ComprometidoLivreMes[]> {
  const supabase = await createClient();
  const resumo = await buscarResumoMensal(mesInicial, meses);
  const mesesHorizonte = resumo.saldo_por_mes.map((s) => s.mes_referencia);

  const { data, error } = await supabase
    .from("transactions")
    .select("mes_referencia, valor")
    .in("mes_referencia", mesesHorizonte)
    .not("divida_id", "is", null);

  if (error) throw error;

  const dividasPorMes = new Map<string, number>();
  for (const linha of (data ?? []) as { mes_referencia: string; valor: number }[]) {
    dividasPorMes.set(
      linha.mes_referencia,
      (dividasPorMes.get(linha.mes_referencia) ?? 0) + linha.valor
    );
  }

  return resumo.saldo_por_mes.map((mes) => {
    const comprometido = mes.despesas_fixas + (dividasPorMes.get(mes.mes_referencia) ?? 0);
    return {
      mes_referencia: mes.mes_referencia,
      comprometido,
      livre: mes.receita - comprometido,
      percentual_comprometido: mes.receita > 0 ? comprometido / mes.receita : null,
    };
  });
}

async function buscarPrimeiroMesComTransacaoConfirmada(
  supabase: SupabaseClient
): Promise<string | null> {
  const { data, error } = await supabase
    .from("transactions")
    .select("mes_referencia")
    .eq("pago", true)
    .order("mes_referencia", { ascending: true })
    .limit(1);

  if (error) throw error;
  return data && data.length > 0 ? (data[0].mes_referencia as string) : null;
}

/**
 * Reserva real acumulada (RF06, spec 010): soma dos saldos mensais de
 * transações confirmadas, desde o primeiro mês com dado no sistema até o
 * mês atual — sem exigir saldo inicial informado manualmente (decisão do
 * usuário na rodada de clarificação).
 */
async function calcularReservaReal(supabase: SupabaseClient): Promise<number> {
  const mesInicial = await buscarPrimeiroMesComTransacaoConfirmada(supabase);
  if (!mesInicial) return 0;

  const { data, error } = await supabase
    .from("transactions")
    .select("valor, valor_liquido, tipo")
    .eq("pago", true)
    .gte("mes_referencia", mesInicial)
    .lte("mes_referencia", mesAtualSaoPaulo());

  if (error) throw error;

  const linhas = (data ?? []) as {
    valor: number;
    valor_liquido: number | null;
    tipo: "receita" | "despesa";
  }[];
  const receita = linhas
    .filter((l) => l.tipo === "receita")
    .reduce((soma, l) => soma + (l.valor_liquido ?? l.valor), 0);
  const despesa = linhas
    .filter((l) => l.tipo === "despesa")
    .reduce((soma, l) => soma + l.valor, 0);

  return receita - despesa;
}

/**
 * Reserva projetada nos horizontes de 3/6/12 meses a partir de hoje (RF05),
 * aplicando `metaPercentual` sobre o "livre" de cada mês, comparada à
 * reserva real acumulada (RF06/RF07). Recebe `comprometidoLivre` já
 * calculado (deve cobrir ao menos os 12 meses do maior horizonte) em vez de
 * recalculá-lo — evita duplicar a consulta cara de `buscarResumoMensal`
 * quando o chamador já tem esse dado (ver `GET /api/dashboard/fluxo-caixa`).
 */
export async function calcularReservaProjetada(
  comprometidoLivre: ComprometidoLivreMes[],
  mesInicial: string,
  metaPercentual: number
): Promise<ReservaResultado> {
  const supabase = await createClient();
  const horizonteMaximo = Math.max(...HORIZONTES_RESERVA);
  const mesesHorizonte = gerarMesesReferencia(mesInicial, horizonteMaximo);
  const livrePorMes = new Map(comprometidoLivre.map((m) => [m.mes_referencia, m.livre]));

  const projetada: ReservaProjetadaHorizonte[] = HORIZONTES_RESERVA.map((horizonteMeses) => {
    let acumulado = 0;
    for (let i = 0; i < horizonteMeses; i++) {
      acumulado += metaPercentual * (livrePorMes.get(mesesHorizonte[i]) ?? 0);
    }
    return {
      horizonte_meses: horizonteMeses,
      valor: acumulado,
      mes_final: mesesHorizonte[horizonteMeses - 1],
    };
  });

  const realAcumulada = await calcularReservaReal(supabase);

  return { meta_percentual: metaPercentual, projetada, real_acumulada: realAcumulada };
}

/**
 * Saldo projetado dia a dia para os próximos `dias` a partir de hoje (RF09),
 * destacando dias em que o acumulado fica negativo (RF11). O acumulado
 * parte de zero — é o fluxo líquido projetado, não um saldo bancário real
 * (o produto não guarda saldo inicial informado manualmente).
 */
export async function calcularFluxoCaixaDiario(dias: number): Promise<FluxoCaixaDia[]> {
  const supabase = await createClient();
  const hoje = hojeSaoPaulo();
  const fim = adicionarDias(hoje, dias - 1);

  const { data, error } = await supabase
    .from("transactions")
    .select("data, valor, valor_liquido, tipo")
    .gte("data", hoje)
    .lte("data", fim);

  if (error) throw error;

  const linhas = (data ?? []) as {
    data: string;
    valor: number;
    valor_liquido: number | null;
    tipo: "receita" | "despesa";
  }[];

  const netPorDia = new Map<string, number>();
  for (const linha of linhas) {
    const valor = linha.tipo === "receita" ? (linha.valor_liquido ?? linha.valor) : -linha.valor;
    netPorDia.set(linha.data, (netPorDia.get(linha.data) ?? 0) + valor);
  }

  const diasHorizonte = Array.from({ length: dias }, (_, i) => adicionarDias(hoje, i));

  let acumulado = 0;
  return diasHorizonte.map((dia) => {
    acumulado += netPorDia.get(dia) ?? 0;
    return { data: dia, saldo_projetado: acumulado, negativo: acumulado < 0 };
  });
}

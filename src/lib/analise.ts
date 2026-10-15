import type { MesDashboard, ResumoDashboard } from "@/lib/queries/dashboard";
import type { DividaComStatus } from "@/lib/queries/dividas";
import type { DespesaCategoria } from "@/lib/queries/projecao";
import { gerarMesesReferencia } from "@/lib/utils";

/**
 * Cálculos em memória da tela Análise (spec 038, ADR-005): tudo sai do
 * resumo do dashboard e da lista de dívidas já lidos — nenhuma query nova.
 * Passado usa o realizado; mês atual e futuro, o previsto (ADR-118 do PRD).
 */

/** Codificação das barras do DS: realizado, mês atual, previsto, sem projeção. */
export type TipoMes = "real" | "atual" | "prev" | "sem";

export function tipoMes(mes: MesDashboard): TipoMes {
  if (mes.sem_dados) return "sem";
  if (mes.periodo === "passado") return "real";
  return mes.periodo === "atual" ? "atual" : "prev";
}

/** Receita, despesa e sobra do mês no recorte certo (realizado × previsto). */
export function valoresMes(mes: MesDashboard) {
  if (mes.periodo === "passado") {
    return {
      receita: mes.receita_realizada,
      despesa: mes.despesa_realizada,
      sobra: mes.sobra_realizada,
    };
  }
  return {
    receita: mes.receita_prevista,
    despesa: mes.despesa_prevista,
    sobra: mes.sobra_prevista,
  };
}

/** Os 12 meses a partir do atual (atual + 11 seguintes). */
export function proximos12Meses(resumo: ResumoDashboard): MesDashboard[] {
  const inicio = resumo.meses.findIndex((m) => m.periodo === "atual");
  return inicio < 0 ? [] : resumo.meses.slice(inicio, inicio + 12);
}

/** Sobra acumulada prevista nos próximos 12 meses (RF59). */
export function sobraAcumulada(resumo: ResumoDashboard) {
  const meses = proximos12Meses(resumo);
  const projetados = meses.filter((m) => !m.sem_dados);
  const semProjecao = meses.filter((m) => m.sem_dados);
  return {
    total: projetados.reduce((soma, m) => soma + m.sobra_prevista, 0),
    meses_com_projecao: projetados.length,
    meses_sem_projecao: semProjecao.length,
    primeiro_sem_projecao: semProjecao[0]?.mes_referencia ?? null,
  };
}

/** Mês mais apertado e meses com sobra prevista negativa (RF58). */
export function mesesApertados(resumo: ResumoDashboard) {
  const projetados = proximos12Meses(resumo).filter((m) => !m.sem_dados);
  const maisApertado = projetados.reduce<MesDashboard | null>(
    (menor, m) => (menor === null || m.sobra_prevista < menor.sobra_prevista ? m : menor),
    null
  );
  return {
    mais_apertado: maisApertado,
    negativos: projetados.filter((m) => m.sobra_prevista < 0),
  };
}

export interface AlivioDivida {
  divida_id: string;
  nome: string;
  /** Último mês com parcela ("YYYY-MM"). */
  mes_fim: string;
  /** Mês em que a parcela deixa de sair ("YYYY-MM"). */
  mes_alivio: string;
  valor_parcela: number;
  /** Soma das parcelas que já terminaram até `mes_alivio`, inclusive esta. */
  acumulado: number;
}

/**
 * Alívio de dívidas (RF60): para cada dívida ativa não quitada, em ordem
 * cronológica de término, quanto a sobra mensal sobe no mês seguinte ao fim.
 */
export function alivioDividas(dividas: DividaComStatus[]): AlivioDivida[] {
  const ativas = dividas
    .filter((d) => d.ativo && !d.quitada && d.parcelas_restantes > 0)
    .sort(
      (a, b) =>
        a.data_quitacao_projetada.localeCompare(b.data_quitacao_projetada) ||
        a.nome.localeCompare(b.nome, "pt-BR")
    );

  let acumulado = 0;
  return ativas.map((d) => {
    acumulado += d.valor_parcela;
    return {
      divida_id: d.id,
      nome: d.nome,
      mes_fim: d.data_quitacao_projetada,
      mes_alivio: gerarMesesReferencia(d.data_quitacao_projetada, 2)[1],
      valor_parcela: d.valor_parcela,
      acumulado,
    };
  });
}

/** Mínimo e máximo de meses realizados na média da variação (RF61 / RF06 do PRD). */
const MESES_MEDIA_MIN = 3;
const MESES_MEDIA_MAX = 6;

export interface VariacaoCategoriaAnalise {
  categoria_id: string;
  categoria_nome: string;
  valor_atual: number;
  media: number;
  diferenca: number;
  /** null quando a média é zero (categoria nova). */
  percentual: number | null;
}

/**
 * Variação de gastos (RF61): despesa prevista do mês atual contra a média da
 * despesa realizada dos últimos 3 a 6 meses passados com dados.
 *
 * Por categoria é uma aproximação, porque o resumo não traz a série mensal
 * por categoria: compara `distribuicao.mes_atual` (só despesas já
 * confirmadas no mês) com a média mensal de `distribuicao.ultimos_12`
 * (total dos 12 meses passados ÷ meses passados com dados). Por isso o
 * recorte por categoria tende a subir ao longo do mês, à medida que as
 * contas são pagas.
 */
export function variacaoGastos(resumo: ResumoDashboard) {
  const passados = resumo.meses.filter((m) => m.periodo === "passado" && !m.sem_dados);
  const base = passados.slice(-MESES_MEDIA_MAX);
  const atual = resumo.meses.find((m) => m.periodo === "atual");
  const despesaAtual = atual?.despesa_prevista ?? 0;

  const media =
    base.length > 0 ? base.reduce((soma, m) => soma + m.despesa_realizada, 0) / base.length : 0;
  const diferenca = despesaAtual - media;

  const mesesComDados = passados.length;
  const mediaPorCategoria = new Map(
    resumo.distribuicao.ultimos_12.map((c) => [
      c.categoria_id,
      { nome: c.categoria_nome, media: mesesComDados > 0 ? c.valor / mesesComDados : 0 },
    ])
  );
  const atualPorCategoria = new Map(
    resumo.distribuicao.mes_atual.map((c) => [c.categoria_id, c])
  );
  const ids = new Set([...mediaPorCategoria.keys(), ...atualPorCategoria.keys()]);

  const categorias: VariacaoCategoriaAnalise[] = [...ids].map((id) => {
    const valor_atual = atualPorCategoria.get(id)?.valor ?? 0;
    const mediaCategoria = mediaPorCategoria.get(id)?.media ?? 0;
    return {
      categoria_id: id,
      categoria_nome:
        atualPorCategoria.get(id)?.categoria_nome ?? mediaPorCategoria.get(id)?.nome ?? "Sem categoria",
      valor_atual,
      media: mediaCategoria,
      diferenca: valor_atual - mediaCategoria,
      percentual: mediaCategoria > 0 ? (valor_atual - mediaCategoria) / mediaCategoria : null,
    };
  });

  const crescem = categorias
    .filter((c) => c.diferenca > 0.005)
    .sort((a, b) => b.diferenca - a.diferenca)
    .slice(0, 3);

  return {
    despesa_atual: despesaAtual,
    media,
    diferenca,
    percentual: media > 0 ? diferenca / media : null,
    meses_base: base.length,
    pouco_historico: base.length < MESES_MEDIA_MIN,
    categorias_que_mais_crescem: crescem,
  };
}

/** Máximo de categorias com cor própria; o resto vira "Outras" (RF56). */
export const MAX_CATEGORIAS = 6;

export interface BarraCategoria {
  nome: string;
  valor: number;
  percentual: number;
  /** Índice da paleta categórica (0–5); null para "Outras". */
  cor: number | null;
}

/** Até 6 categorias em ordem de valor + "Outras" com o restante (RF56, ADR-106). */
export function agruparCategorias(categorias: DespesaCategoria[]): BarraCategoria[] {
  const ordenadas = [...categorias].filter((c) => c.valor > 0).sort((a, b) => b.valor - a.valor);
  const principais = ordenadas.slice(0, MAX_CATEGORIAS).map((c, i) => ({
    nome: c.categoria_nome,
    valor: c.valor,
    percentual: c.percentual,
    cor: i,
  }));
  const resto = ordenadas.slice(MAX_CATEGORIAS);
  if (resto.length === 0) return principais;
  return [
    ...principais,
    {
      nome: "Outras",
      valor: resto.reduce((soma, c) => soma + c.valor, 0),
      percentual: resto.reduce((soma, c) => soma + c.percentual, 0),
      cor: null,
    },
  ];
}

/** Meses passados com dados, do mais recente ao mais antigo (RF57). */
export function historicoMeses(resumo: ResumoDashboard): MesDashboard[] {
  return resumo.meses.filter((m) => m.periodo === "passado" && !m.sem_dados).reverse();
}

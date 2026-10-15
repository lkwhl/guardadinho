import type { EstadoCheck } from "@/components/ui/check-pagamento";
import type { TomBadge } from "@/components/ui/badge";
import { capitalizar, diaMes, diasEntre, diaSemanaCurto } from "@/lib/formatacao";
import type { DividaComStatus } from "@/lib/queries/dividas";
import type { Transacao } from "@/lib/schemas/transacao.schema";

/**
 * Lançamento = transação enriquecida com nome, categoria e origem para as
 * linhas do DS (spec 038, RF19). Funções puras de apresentação, portadas do
 * protótipo (`rotuloVenc`, `statusDe`, agrupamentos do Início B e Transações).
 */
export type OrigemLancamento = "avulsa" | "divida" | "fonte" | "regra";

export interface Lancamento {
  transacao: Transacao;
  nome: string;
  categoria_nome: string;
  origem: OrigemLancamento;
  /** Conta recorrente variável — valor estimado até ser confirmado. */
  variavel: boolean;
  divida: DividaComStatus | null;
  /** Número desta parcela e total (dívidas). */
  parcela: { numero: number; total: number } | null;
}

/** Valor exibido: receita usa o líquido histórico quando houver (ADR-122). */
export function valorLancamento(transacao: Transacao): number {
  return transacao.tipo === "receita"
    ? (transacao.valor_liquido ?? transacao.valor)
    : transacao.valor;
}

function diasAteVencimento(transacao: Transacao, hoje: string) {
  return diasEntre(hoje, transacao.data);
}

function ehDoMesAtual(transacao: Transacao, hoje: string) {
  return transacao.mes_referencia === hoje.slice(0, 7);
}

export function estaAtrasada(transacao: Transacao, hoje: string) {
  return (
    !transacao.pago &&
    transacao.tipo === "despesa" &&
    transacao.data < hoje
  );
}

export function estadoCheck(transacao: Transacao, hoje: string): EstadoCheck {
  if (transacao.pago) return "pago";
  if (transacao.tipo === "receita") return "receber";
  if (estaAtrasada(transacao, hoje)) return "atrasada";
  if (transacao.data === hoje) return "hoje";
  return "a_pagar";
}

/** "Pago em 05/10", "Atrasada 3 dias", "Vence hoje", "Vence sex, 17", "Vence 28/10". */
export function rotuloVencimento(transacao: Transacao, hoje: string): string {
  const receita = transacao.tipo === "receita";
  if (transacao.pago) return `${receita ? "Recebido" : "Pago"} em ${diaMes(transacao.data)}`;
  if (estaAtrasada(transacao, hoje)) {
    const dias = -diasAteVencimento(transacao, hoje);
    return `Atrasada ${dias} ${dias === 1 ? "dia" : "dias"}`;
  }
  if (!ehDoMesAtual(transacao, hoje)) {
    return `${receita ? "Previsto" : "Vence"} ${diaMes(transacao.data)}`;
  }
  const dias = diasAteVencimento(transacao, hoje);
  if (dias === 0) return receita ? "Cai hoje" : "Vence hoje";
  if (dias === 1) return receita ? "Cai amanhã" : "Vence amanhã";
  if (dias > 1 && dias <= 6) {
    return `${receita ? "Cai" : "Vence"} ${diaSemanaCurto(transacao.data)}, ${Number(transacao.data.slice(8))}`;
  }
  return `${receita ? "Previsto" : "Vence"} ${diaMes(transacao.data)}`;
}

/** Sufixo da meta: "parcela 8/36", "estimado" ou a categoria. */
export function sufixoLancamento(lancamento: Lancamento): string {
  if (lancamento.parcela) return `parcela ${lancamento.parcela.numero}/${lancamento.parcela.total}`;
  if (lancamento.variavel && !lancamento.transacao.pago) return "estimado";
  return lancamento.categoria_nome;
}

export function tomMetaLancamento(
  transacao: Transacao,
  hoje: string
): "negativo" | "atencao" | "neutro" {
  if (estaAtrasada(transacao, hoje)) return "negativo";
  if (!transacao.pago && transacao.data === hoje) return "atencao";
  return "neutro";
}

/** Badge de status do lançamento (sheets de confirmar/detalhe). */
export function statusLancamento(
  transacao: Transacao,
  hoje: string
): { rotulo: string; tom: TomBadge } {
  if (transacao.pago) {
    return { rotulo: transacao.tipo === "receita" ? "Recebido" : "Pago", tom: "pago" };
  }
  if (transacao.tipo === "receita") return { rotulo: "A receber", tom: "projetado" };
  if (estaAtrasada(transacao, hoje)) return { rotulo: "Atrasada", tom: "atrasada" };
  if (transacao.data === hoje) return { rotulo: "Vence hoje", tom: "a_pagar" };
  return { rotulo: "A pagar", tom: "a_pagar" };
}

export function somarLancamentos(lancamentos: Lancamento[]): number {
  return lancamentos.reduce((total, l) => total + valorLancamento(l.transacao), 0);
}

function porData(a: Lancamento, b: Lancamento) {
  return a.transacao.data.localeCompare(b.transacao.data) || a.nome.localeCompare(b.nome);
}

export interface GrupoLancamentos {
  chave: string;
  titulo: string;
  tom: "neutro" | "negativo" | "atencao";
  lancamentos: Lancamento[];
  total: number;
  /** "Pagas e recebidas" do Início é recolhível. */
  recolhivel?: boolean;
}

function grupo(
  chave: string,
  titulo: string,
  lancamentos: Lancamento[],
  tom: GrupoLancamentos["tom"] = "neutro",
  recolhivel = false
): GrupoLancamentos {
  return { chave, titulo, tom, lancamentos, total: somarLancamentos(lancamentos), recolhivel };
}

/**
 * Agenda do mês atual (Início B — spec 038, RF16): Atrasadas, um grupo por
 * dia a partir de hoje e "Pagas e recebidas · N".
 */
export function agruparAgenda(lancamentos: Lancamento[], hoje: string): GrupoLancamentos[] {
  const pendentes = lancamentos.filter((l) => !l.transacao.pago).sort(porData);
  const atrasadas = pendentes.filter((l) => estaAtrasada(l.transacao, hoje));
  const grupos: GrupoLancamentos[] = [];
  if (atrasadas.length) grupos.push(grupo("atrasadas", "Atrasadas", atrasadas, "negativo"));

  const porDia = new Map<string, Lancamento[]>();
  for (const l of pendentes) {
    if (atrasadas.includes(l)) continue;
    // Receitas pendentes de dias passados entram no dia de hoje.
    const dia = l.transacao.data < hoje ? hoje : l.transacao.data;
    porDia.set(dia, [...(porDia.get(dia) ?? []), l]);
  }
  for (const [dia, itens] of [...porDia.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const dias = diasEntre(hoje, dia);
    const semana = diaSemanaCurto(dia);
    const numero = Number(dia.slice(8));
    const titulo =
      dias === 0
        ? `Hoje · ${semana}, ${numero}`
        : dias === 1
          ? `Amanhã · ${semana}, ${numero}`
          : `${capitalizar(semana)}, ${numero}`;
    grupos.push(grupo(dia, titulo, itens, dias === 0 ? "atencao" : "neutro"));
  }

  const pagos = lancamentos.filter((l) => l.transacao.pago).sort(porData);
  grupos.push(grupo("pagas", `Pagas e recebidas · ${pagos.length}`, pagos, "neutro", true));
  return grupos;
}

export type FiltroTransacoes = "todas" | "apagar" | "pagas" | "receitas";

/** Grupos da tela Transações (spec 038, RF32). */
export function agruparTransacoes(
  lancamentos: Lancamento[],
  filtro: FiltroTransacoes,
  hoje: string
): GrupoLancamentos[] {
  const ordenados = [...lancamentos].sort(porData);
  const despesas = ordenados.filter((l) => l.transacao.tipo === "despesa");
  const receitas = ordenados.filter((l) => l.transacao.tipo === "receita");
  const atrasadas = despesas.filter((l) => estaAtrasada(l.transacao, hoje));
  const aPagar = despesas.filter((l) => !l.transacao.pago && !atrasadas.includes(l));
  const aReceber = receitas.filter((l) => !l.transacao.pago);
  const pagas = ordenados.filter((l) => l.transacao.pago);

  const grupos: GrupoLancamentos[] = [];
  if (filtro === "todas" || filtro === "apagar") {
    if (atrasadas.length) grupos.push(grupo("atrasadas", "Atrasadas", atrasadas, "negativo"));
    if (aPagar.length) grupos.push(grupo("apagar", "A pagar", aPagar));
  }
  if ((filtro === "todas" || filtro === "receitas") && aReceber.length) {
    grupos.push(grupo("areceber", "A receber", aReceber));
  }
  if (filtro !== "apagar") {
    const pagasFiltradas =
      filtro === "receitas" ? pagas.filter((l) => l.transacao.tipo === "receita") : pagas;
    if (pagasFiltradas.length) {
      grupos.push(
        grupo("pagas", filtro === "receitas" ? "Recebidas" : "Pagas e recebidas", pagasFiltradas)
      );
    }
  }
  return grupos;
}

/** Contagens dos chips de Transações. */
export function contarFiltros(lancamentos: Lancamento[]) {
  return {
    apagar: lancamentos.filter((l) => l.transacao.tipo === "despesa" && !l.transacao.pago).length,
    pagas: lancamentos.filter((l) => l.transacao.pago).length,
    receitas: lancamentos.filter((l) => l.transacao.tipo === "receita").length,
  };
}

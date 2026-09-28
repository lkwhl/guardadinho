import { addDays, addMonths, format, subMonths } from "date-fns";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

import type { EstrategiaQuitacaoAntecipada } from "@/lib/schemas/quitacao-antecipada.schema";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formata uma data "YYYY-MM-DD" (Postgres `date`) como "DD/MM/YYYY" via
 * manipulação de string — evita passar por `Date`/timezone, já que o valor
 * é uma data pura, não um instante (RNF03: America/Sao_Paulo).
 */
export function formatarDataIso(dataIso: string) {
  const [ano, mes, dia] = dataIso.split("-");
  return `${dia}/${mes}/${ano}`;
}

/** "Mês atual" ("YYYY-MM") no timezone fixo do produto (RNF03). */
export function mesAtualSaoPaulo(): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());

  const ano = partes.find((p) => p.type === "year")!.value;
  const mes = partes.find((p) => p.type === "month")!.value;
  return `${ano}-${mes}`;
}

/** Gera `quantidade` meses de referência ("YYYY-MM") a partir de `mesInicial`, inclusive. */
export function gerarMesesReferencia(mesInicial: string, quantidade: number): string[] {
  const [ano, mes] = mesInicial.split("-").map(Number);
  const base = new Date(ano, mes - 1, 1);
  return Array.from({ length: quantidade }, (_, i) =>
    format(addMonths(base, i), "yyyy-MM")
  );
}

/** Gera `quantidade` meses de referência ("YYYY-MM") anteriores a `mesReferencia`. */
export function mesesAnteriores(mesReferencia: string, quantidade: number): string[] {
  const [ano, mes] = mesReferencia.split("-").map(Number);
  const base = new Date(ano, mes - 1, 1);
  return Array.from({ length: quantidade }, (_, i) =>
    format(subMonths(base, i + 1), "yyyy-MM")
  );
}

/** "Hoje" ("YYYY-MM-DD") no timezone fixo do produto (RNF03). */
export function hojeSaoPaulo(): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const ano = partes.find((p) => p.type === "year")!.value;
  const mes = partes.find((p) => p.type === "month")!.value;
  const dia = partes.find((p) => p.type === "day")!.value;
  return `${ano}-${mes}-${dia}`;
}

/** Monta "YYYY-MM-DD" clampando o dia ao último dia do mês (ex: 31 em fevereiro → 28/29). */
export function construirDataNoMes(mesReferencia: string, dia: number): string {
  const [ano, mes] = mesReferencia.split("-").map(Number);
  const ultimoDia = new Date(ano, mes, 0).getDate();
  return `${mesReferencia}-${String(Math.min(dia, ultimoDia)).padStart(2, "0")}`;
}

/** Soma `dias` a uma data "YYYY-MM-DD" (Postgres `date`), retornando "YYYY-MM-DD". */
export function adicionarDias(dataIso: string, dias: number): string {
  const [ano, mes, dia] = dataIso.split("-").map(Number);
  return format(addDays(new Date(ano, mes - 1, dia), dias), "yyyy-MM-dd");
}

const MESES_ABREVIADOS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

/** Formata um `mes_referencia` ("YYYY-MM") como "Mês de AAAA" (ex.: "Ago de 2026"). */
export function formatarMesLabel(mesReferencia: string): string {
  const [ano, mes] = mesReferencia.split("-");
  return `${MESES_ABREVIADOS[Number(mes) - 1]} de ${ano}`;
}

export interface PlanoQuitacaoAntecipada {
  quitada: boolean;
  quantidade_parcelas_restantes: number;
  valor_parcela: number;
}

/**
 * Prévia do plano de quitação antecipada (RF07, spec 023), calculada no
 * client com a mesma fórmula aplicada por `fn_quitar_antecipadamente_divida`
 * (ADR-005) — sem chamada de rede extra de simulação. `incluiTransacaoAtual`
 * indica se o abatimento acontece junto da confirmação de uma parcela do mês
 * (que sai do total de parcelas restantes antes de recalcular as demais).
 */
export function calcularPlanoQuitacaoAntecipada(params: {
  parcelasRestantesAntes: number;
  valorParcelaAtual: number;
  valorAbatido: number;
  incluiTransacaoAtual: boolean;
  estrategia: EstrategiaQuitacaoAntecipada;
}): PlanoQuitacaoAntecipada {
  const {
    parcelasRestantesAntes,
    valorParcelaAtual,
    valorAbatido,
    incluiTransacaoAtual,
    estrategia,
  } = params;

  const saldoRestanteAtual = parcelasRestantesAntes * valorParcelaAtual;
  const saldoApos = saldoRestanteAtual - valorAbatido;

  if (saldoApos <= 0) {
    return { quitada: true, quantidade_parcelas_restantes: 0, valor_parcela: 0 };
  }

  const parcelasConsideradas = parcelasRestantesAntes - (incluiTransacaoAtual ? 1 : 0);

  const novaQuantidade =
    estrategia === "manter_valor_parcela"
      ? Math.ceil(saldoApos / valorParcelaAtual)
      : Math.max(1, parcelasConsideradas);

  const novoValor = Math.round((saldoApos / novaQuantidade) * 100) / 100;

  return {
    quitada: false,
    quantidade_parcelas_restantes: novaQuantidade,
    valor_parcela: novoValor,
  };
}

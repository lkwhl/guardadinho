import { addDays, addMonths, format, subMonths } from "date-fns";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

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

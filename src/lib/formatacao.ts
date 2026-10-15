/**
 * Formatos de exibição do DS (spec 038, RNF05): moeda sempre com centavos e
 * algarismos tabulares; formato compacto "mil" só onde o DS desenha
 * (faixas de meses, resumos curtos).
 */
const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const decimalCompacto = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatarMoeda(valor: number): string {
  return moeda.format(valor);
}

/** "R$ 3.240" + ",00" — para o valor em destaque com centavos menores. */
export function partesMoeda(valor: number): { inteiro: string; centavos: string } {
  const texto = moeda.format(valor);
  const virgula = texto.lastIndexOf(",");
  return { inteiro: texto.slice(0, virgula), centavos: texto.slice(virgula) };
}

/** "3,2 mil" / "−1,1 mil" / "860" — sem "R$", para leituras compactas. */
export function formatarMilCompacto(valor: number): string {
  const sinal = valor < 0 ? "−" : "";
  const absoluto = Math.abs(valor);
  if (absoluto < 1000) return `${sinal}${Math.round(absoluto)}`;
  return `${sinal}${decimalCompacto.format(absoluto / 1000)} mil`;
}

const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MESES_LONGOS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
const DIAS_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function capitalizar(texto: string) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function partesMes(mesReferencia: string) {
  const [ano, mes] = mesReferencia.split("-").map(Number);
  return { ano, indice: mes - 1 };
}

/** "out" */
export function mesCurto(mesReferencia: string): string {
  return MESES_CURTOS[partesMes(mesReferencia).indice];
}

/** "out/26" */
export function mesAnoCurto(mesReferencia: string): string {
  const { ano, indice } = partesMes(mesReferencia);
  return `${MESES_CURTOS[indice]}/${String(ano).slice(2)}`;
}

/** "out/2026" */
export function mesAnoCompleto(mesReferencia: string): string {
  const { ano, indice } = partesMes(mesReferencia);
  return `${MESES_CURTOS[indice]}/${ano}`;
}

/** "outubro" */
export function nomeMes(mesReferencia: string): string {
  return MESES_LONGOS[partesMes(mesReferencia).indice];
}

/** "Outubro 2026" */
export function tituloMes(mesReferencia: string): string {
  const { ano, indice } = partesMes(mesReferencia);
  return `${capitalizar(MESES_LONGOS[indice])} ${ano}`;
}

function dataLocal(dataIso: string) {
  const [ano, mes, dia] = dataIso.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

/** "15/10" */
export function diaMes(dataIso: string): string {
  const [, mes, dia] = dataIso.split("-");
  return `${dia}/${mes}`;
}

/** "qui" */
export function diaSemanaCurto(dataIso: string): string {
  return DIAS_SEMANA[dataLocal(dataIso).getDay()];
}

/** "qui, 15 de outubro" */
export function dataPorExtenso(dataIso: string): string {
  const data = dataLocal(dataIso);
  return `${DIAS_SEMANA[data.getDay()]}, ${data.getDate()} de ${MESES_LONGOS[data.getMonth()]}`;
}

/** Diferença em dias entre duas datas "YYYY-MM-DD" (b − a). */
export function diasEntre(a: string, b: string): number {
  const msDia = 24 * 60 * 60 * 1000;
  return Math.round((dataLocal(b).getTime() - dataLocal(a).getTime()) / msDia);
}

/** Saudação por horário em America/Sao_Paulo (spec 038, RF13). */
export function saudacao(agora = new Date()): string {
  const hora = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      hour12: false,
    }).format(agora)
  );
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}

export { capitalizar };

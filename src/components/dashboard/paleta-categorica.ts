/**
 * Paleta categórica dos gráficos por categoria/conta (spec 029, ADR-003):
 * 6 tons a partir de accent/gold/warn do tema, validados pela skill `dataviz`
 * (lightness, chroma, separação CVD ≥ 8 e normal ≥ 15 nos pares adjacentes).
 * Ordem fixa — nunca ciclar: acima de 6 séries, agrupar em "Outras".
 */
export const PALETA_CATEGORICA = [
  "#2f8f5e",
  "#c9973f",
  "#3f7fb0",
  "#b5502e",
  "#9a6fb0",
  "#7a9a2a",
] as const;

export const MAX_FATIAS = PALETA_CATEGORICA.length;

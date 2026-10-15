/**
 * Features desligáveis por variável de ambiente (spec 032, ADR-001) — fonte
 * única consumida pelo menu (`sidebar.tsx`) e pelo bloqueio server-side
 * (`src/proxy.ts`). Uma feature só fica ligada com o valor exato `"true"`
 * (RF02); ausente ou qualquer outro valor = desligada.
 *
 * Cada `process.env.NEXT_PUBLIC_FEATURE_*` precisa aparecer literalmente
 * aqui: o Next só embute no bundle client variáveis acessadas por nome
 * estático (acesso dinâmico `process.env[nome]` chega `undefined` no
 * browser). Por serem lidas no build, mudar uma flag exige novo deploy.
 */
export type FeatureId = "dia_a_dia" | "compras" | "simulador" | "auditoria";

export interface Feature {
  id: FeatureId;
  ligada: boolean;
  /** Prefixos de rota de página (inclui sub-rotas). */
  paginas: string[];
  /** Prefixos de rota de API (inclui sub-rotas). */
  apis: string[];
}

export const FEATURES: Feature[] = [
  {
    id: "dia_a_dia",
    ligada: process.env.NEXT_PUBLIC_FEATURE_DIA_A_DIA === "true",
    paginas: ["/dia-a-dia"],
    apis: ["/api/dashboard/dia-a-dia"],
  },
  {
    id: "compras",
    ligada: process.env.NEXT_PUBLIC_FEATURE_COMPRAS === "true",
    paginas: ["/compras"],
    apis: ["/api/compras"],
  },
  {
    id: "simulador",
    ligada: process.env.NEXT_PUBLIC_FEATURE_SIMULADOR === "true",
    paginas: ["/simulador"],
    apis: ["/api/simulador"],
  },
  {
    id: "auditoria",
    ligada: process.env.NEXT_PUBLIC_FEATURE_AUDITORIA === "true",
    paginas: ["/auditoria"],
    apis: [],
  },
];

export function featureLigada(id: FeatureId): boolean {
  return FEATURES.some((feature) => feature.id === id && feature.ligada);
}

function casaPrefixo(pathname: string, prefixo: string): boolean {
  return pathname === prefixo || pathname.startsWith(`${prefixo}/`);
}

/** Classifica o path como página ou API de uma feature desligada (RF04/RF05). */
export function rotaDeFeatureDesligada(pathname: string): "pagina" | "api" | null {
  for (const feature of FEATURES) {
    if (feature.ligada) continue;
    if (feature.apis.some((prefixo) => casaPrefixo(pathname, prefixo))) return "api";
    if (feature.paginas.some((prefixo) => casaPrefixo(pathname, prefixo))) return "pagina";
  }
  return null;
}

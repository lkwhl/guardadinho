import {
  Archive,
  ArrowLeftRight,
  ChartColumn,
  History,
  House,
  Landmark,
  PiggyBank,
  Repeat,
  ShoppingCart,
  Tags,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { FEATURES, type FeatureId } from "@/lib/features";

export type NavItem = { href: string; label: string; icon: LucideIcon; descricao?: string };

// Rótulos do DS (spec 038, RF07): "Início" e "Recorrentes" cabem inteiros na barra.
const INICIO: NavItem = { href: "/", label: "Início", icon: House };
const TRANSACOES: NavItem = { href: "/transacoes", label: "Transações", icon: ArrowLeftRight };
const DIVIDAS: NavItem = { href: "/dividas", label: "Dívidas", icon: Landmark };
const RECORRENTES: NavItem = { href: "/regras", label: "Recorrentes", icon: Repeat };
const CASA: NavItem = { href: "/casa", label: "Casa", icon: House };
const INVESTIMENTOS: NavItem = { href: "/investimentos", label: "Investimentos", icon: PiggyBank };
const FONTES_RENDA: NavItem = { href: "/fontes-renda", label: "Fontes de renda", icon: Wallet };
const ANALISE: NavItem = { href: "/analise", label: "Análise", icon: ChartColumn };
const CATEGORIAS: NavItem = { href: "/categorias", label: "Categorias", icon: Tags };
const ARQUIVO: NavItem = { href: "/arquivo", label: "Arquivo", icon: Archive };

const ITENS_FEATURE: Record<FeatureId, NavItem> = {
  compras: { href: "/compras", label: "Compras", icon: ShoppingCart },
  simulador: { href: "/simulador", label: "Simulador", icon: TrendingUp },
  auditoria: { href: "/auditoria", label: "Auditoria", icon: History },
};

/** Features ligadas por env var (spec 032, RF03). */
const ITENS_FEATURES_LIGADAS = FEATURES.filter((feature) => feature.ligada).map(
  (feature) => ITENS_FEATURE[feature.id]
);

// Mobile (spec 038, RF07/RF08): 4 destinos na barra inferior; o resto no "Mais".
export const NAV_BARRA_INFERIOR: NavItem[] = [INICIO, TRANSACOES, DIVIDAS, RECORRENTES];
export const NAV_MAIS: NavItem[] = [
  CASA,
  INVESTIMENTOS,
  FONTES_RENDA,
  ANALISE,
  CATEGORIAS,
  ARQUIVO,
  ...ITENS_FEATURES_LIGADAS,
];

// Desktop (spec 038, RF12): os mesmos destinos, em dois grupos.
export const NAV_PRINCIPAL: NavItem[] = [
  ...NAV_BARRA_INFERIOR,
  FONTES_RENDA,
  CASA,
  INVESTIMENTOS,
  ANALISE,
];
export const NAV_SECUNDARIO: NavItem[] = [CATEGORIAS, ARQUIVO, ...ITENS_FEATURES_LIGADAS];

export const HREF_CONTA = "/account";

export function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

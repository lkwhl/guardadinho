import {
  Archive,
  ArrowLeftRight,
  History,
  House,
  Landmark,
  LayoutDashboard,
  PiggyBank,
  Repeat,
  ShoppingCart,
  Tags,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { FEATURES, type FeatureId } from "@/lib/features";

export type NavItem = { href: string; label: string; icon: LucideIcon };

const DASHBOARD: NavItem = { href: "/", label: "Dashboard", icon: LayoutDashboard };
const TRANSACOES: NavItem = { href: "/transacoes", label: "Transações", icon: ArrowLeftRight };
const CATEGORIAS: NavItem = { href: "/categorias", label: "Categorias", icon: Tags };
const CONTAS_RECORRENTES: NavItem = { href: "/regras", label: "Contas Recorrentes", icon: Repeat };
const FONTES_RENDA: NavItem = { href: "/fontes-renda", label: "Fontes de Renda", icon: Wallet };
const DIVIDAS: NavItem = { href: "/dividas", label: "Dívidas", icon: Landmark };
const CASA: NavItem = { href: "/casa", label: "Casa", icon: House };
const INVESTIMENTOS: NavItem = {
  href: "/investimentos",
  label: "Investimentos",
  icon: PiggyBank,
};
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

// Desktop (spec 032, RF01): menu principal fixo + grupo secundário.
// Casa após Dívidas (spec 036, RF01); Investimentos após Casa (spec 037, RF03).
export const NAV_PRINCIPAL: NavItem[] = [
  DASHBOARD,
  TRANSACOES,
  CATEGORIAS,
  CONTAS_RECORRENTES,
  FONTES_RENDA,
  DIVIDAS,
  CASA,
  INVESTIMENTOS,
];
export const NAV_SECUNDARIO: NavItem[] = [ARQUIVO, ...ITENS_FEATURES_LIGADAS];

// Mobile (spec 035, RF07/RF08): 4 atalhos na barra inferior; o resto em "Mais".
export const NAV_BARRA_INFERIOR: NavItem[] = [DASHBOARD, TRANSACOES, DIVIDAS, CONTAS_RECORRENTES];
export const NAV_MAIS: NavItem[] = [
  CASA,
  INVESTIMENTOS,
  CATEGORIAS,
  FONTES_RENDA,
  ARQUIVO,
  ...ITENS_FEATURES_LIGADAS,
];

export function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

import type { SaldoMensal } from "@/lib/queries/projecao";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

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

function formatarMesLabel(mesReferencia: string) {
  const [ano, mes] = mesReferencia.split("-");
  return `${MESES_ABREVIADOS[Number(mes) - 1]}/${ano.slice(2)}`;
}

interface ComposicaoDespesasChartProps {
  dados: SaldoMensal[];
}

interface TooltipPayload {
  payload: SaldoMensal;
}

function TooltipComposicao({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
}) {
  if (!active || !payload?.length) return null;
  const dado = payload[0].payload;

  return (
    <div className="rounded-md border border-border bg-card-bg px-3 py-2 text-xs shadow-sm">
      <p className="font-medium text-ink">{formatarMesLabel(dado.mes_referencia)}</p>
      <p className="text-ink-muted-text">Fixas: {formatterMoeda.format(dado.despesas_fixas)}</p>
      <p className="text-ink-muted-text">
        Variáveis: {formatterMoeda.format(dado.despesas_variaveis)}
      </p>
    </div>
  );
}

/**
 * Gráfico de barras empilhadas com o total de despesas fixas vs. variáveis
 * por mês (RF03, spec 007 / RF01, spec 008 — Recharts).
 */
export function ComposicaoDespesasChart({ dados }: ComposicaoDespesasChartProps) {
  if (dados.length === 0) {
    return (
      <p className="text-sm text-ink-muted-text">
        Nenhuma transação materializada neste horizonte ainda.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-4 text-xs text-ink-muted-text">
        <span className="flex items-center gap-1">
          <span className="inline-block size-2 rounded-full bg-primary" />
          Fixas
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block size-2 rounded-full bg-gold" />
          Variáveis
        </span>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={dados} margin={{ top: 16, right: 8, bottom: 8, left: 8 }}>
          <XAxis
            dataKey="mes_referencia"
            tickFormatter={formatarMesLabel}
            tick={{ fill: "var(--ink-muted-text)", fontSize: 10 }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
          />
          <Tooltip content={<TooltipComposicao />} cursor={{ fill: "var(--muted)" }} />
          <Bar dataKey="despesas_fixas" stackId="despesas" fill="var(--primary)" />
          <Bar dataKey="despesas_variaveis" stackId="despesas" fill="var(--gold)" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

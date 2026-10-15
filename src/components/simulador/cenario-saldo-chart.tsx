"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

import type { ProjecaoMesCenario } from "@/lib/queries/simulador-projecao";
import { formatarMesLabel } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

interface TooltipPayload {
  payload: ProjecaoMesCenario;
}

function TooltipSaldo({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) {
  if (!active || !payload?.length) return null;
  const dado = payload[0].payload;

  return (
    <div className="rounded-[12px] border border-border bg-surface-raised px-3 py-2 text-caption shadow-2">
      <p className="font-medium text-text-1">{formatarMesLabel(dado.mes_referencia)}</p>
      <p className="text-text-3">Real: {formatterMoeda.format(dado.saldo_real)}</p>
      <p className="text-text-3">Cenário: {formatterMoeda.format(dado.saldo_cenario)}</p>
    </div>
  );
}

interface CenarioSaldoChartProps {
  projecao: ProjecaoMesCenario[];
}

/** Saldo projetado mês a mês: situação real vs. cenário hipotético (RF08). */
export function CenarioSaldoChart({ projecao }: CenarioSaldoChartProps) {
  if (projecao.length === 0) {
    return <p className="text-body-m text-text-3">Nenhum dado para o horizonte selecionado.</p>;
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-4 text-caption text-text-3">
        <span className="flex items-center gap-1">
          <span className="inline-block size-2.5 rounded-[3px] bg-border-strong" />
          Real
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block size-2.5 rounded-[3px] bg-accent" />
          Cenário
        </span>
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={projecao} margin={{ top: 16, right: 8, bottom: 8, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="mes_referencia"
            tickFormatter={formatarMesLabel}
            tick={{ fill: "var(--text-3)", fontSize: 12 }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
            minTickGap={24}
          />
          <Tooltip content={<TooltipSaldo />} cursor={{ stroke: "var(--border)" }} />
          <Line
            type="monotone"
            dataKey="saldo_real"
            stroke="var(--border-strong)"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="saldo_cenario"
            stroke="var(--accent)"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

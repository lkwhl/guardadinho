"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

import type { ProjecaoMesCenario } from "@/lib/queries/simulador-projecao";
import { formatarMesLabel } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

interface TooltipPayload {
  payload: ProjecaoMesCenario;
}

function TooltipDespesas({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) {
  if (!active || !payload?.length) return null;
  const dado = payload[0].payload;

  return (
    <div className="rounded-[12px] border border-border bg-surface-raised px-3 py-2 text-caption shadow-2">
      <p className="font-medium text-text-1">{formatarMesLabel(dado.mes_referencia)}</p>
      <p className="text-text-3">
        Dívidas (real): {formatterMoeda.format(dado.despesas_dividas_real)}
      </p>
      <p className="text-text-3">
        Dívidas (cenário): {formatterMoeda.format(dado.despesas_dividas_cenario)}
      </p>
      <p className="text-text-3">
        Recorrentes (real): {formatterMoeda.format(dado.despesas_recorrentes_real)}
      </p>
      <p className="text-text-3">
        Recorrentes (cenário): {formatterMoeda.format(dado.despesas_recorrentes_cenario)}
      </p>
    </div>
  );
}

interface CenarioDespesasChartProps {
  projecao: ProjecaoMesCenario[];
}

/** Despesas por dívida e por conta recorrente, real vs. cenário, mês a mês (RF08). */
export function CenarioDespesasChart({ projecao }: CenarioDespesasChartProps) {
  if (projecao.length === 0) {
    return <p className="text-body-m text-text-3">Nenhum dado para o horizonte selecionado.</p>;
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4 text-caption text-text-3">
        <span className="flex items-center gap-1">
          <span className="inline-block size-2.5 rounded-[3px] bg-data-1/45" />
          Dívidas (real)
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block size-2.5 rounded-[3px] bg-data-1" />
          Dívidas (cenário)
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block size-2.5 rounded-[3px] bg-data-2/45" />
          Recorrentes (real)
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block size-2.5 rounded-[3px] bg-data-2" />
          Recorrentes (cenário)
        </span>
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={projecao} margin={{ top: 16, right: 8, bottom: 8, left: 8 }}>
          <XAxis
            dataKey="mes_referencia"
            tickFormatter={formatarMesLabel}
            tick={{ fill: "var(--text-3)", fontSize: 12 }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
            minTickGap={24}
          />
          <Tooltip content={<TooltipDespesas />} cursor={{ fill: "var(--divider)" }} />
          <Bar dataKey="despesas_dividas_real" fill="var(--data-1)" fillOpacity={0.45} />
          <Bar dataKey="despesas_dividas_cenario" fill="var(--data-1)" />
          <Bar dataKey="despesas_recorrentes_real" fill="var(--data-2)" fillOpacity={0.45} />
          <Bar dataKey="despesas_recorrentes_cenario" fill="var(--data-2)" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

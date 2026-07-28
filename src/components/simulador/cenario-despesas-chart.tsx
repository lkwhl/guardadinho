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
    <div className="rounded-md border border-border bg-card-bg px-3 py-2 text-xs shadow-sm">
      <p className="font-medium text-ink">{formatarMesLabel(dado.mes_referencia)}</p>
      <p className="text-ink-muted-text">
        Dívidas (real): {formatterMoeda.format(dado.despesas_dividas_real)}
      </p>
      <p className="text-ink-muted-text">
        Dívidas (cenário): {formatterMoeda.format(dado.despesas_dividas_cenario)}
      </p>
      <p className="text-ink-muted-text">
        Recorrentes (real): {formatterMoeda.format(dado.despesas_recorrentes_real)}
      </p>
      <p className="text-ink-muted-text">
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
    return <p className="text-sm text-ink-muted-text">Nenhum dado para o horizonte selecionado.</p>;
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted-text">
        <span className="flex items-center gap-1">
          <span className="inline-block size-2 rounded-full bg-[#B7C9BC]" />
          Dívidas (real)
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block size-2 rounded-full bg-primary" />
          Dívidas (cenário)
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block size-2 rounded-full bg-[#DDD3B8]" />
          Recorrentes (real)
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block size-2 rounded-full bg-[#B79A5B]" />
          Recorrentes (cenário)
        </span>
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={projecao} margin={{ top: 16, right: 8, bottom: 8, left: 8 }}>
          <XAxis
            dataKey="mes_referencia"
            tickFormatter={formatarMesLabel}
            tick={{ fill: "var(--ink-muted-text)", fontSize: 10 }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
            minTickGap={24}
          />
          <Tooltip content={<TooltipDespesas />} cursor={{ fill: "var(--muted)" }} />
          <Bar dataKey="despesas_dividas_real" fill="#B7C9BC" />
          <Bar dataKey="despesas_dividas_cenario" fill="var(--primary)" />
          <Bar dataKey="despesas_recorrentes_real" fill="#DDD3B8" />
          <Bar dataKey="despesas_recorrentes_cenario" fill="#B79A5B" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

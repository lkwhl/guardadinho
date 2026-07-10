"use client";

import { Dot, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { FluxoCaixaDia } from "@/lib/queries/projecao";
import { formatarDataIso } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

interface FluxoCaixaDiarioChartProps {
  dados: FluxoCaixaDia[];
}

interface TooltipPayload {
  payload: FluxoCaixaDia;
}

function TooltipFluxo({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) {
  if (!active || !payload?.length) return null;
  const dado = payload[0].payload;

  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <p className="font-medium text-foreground">{formatarDataIso(dado.data)}</p>
      <p className={dado.negativo ? "text-destructive" : "text-muted-foreground"}>
        {formatterMoeda.format(dado.saldo_projetado)}
      </p>
    </div>
  );
}

interface DotFluxoProps {
  cx?: number;
  cy?: number;
  payload?: FluxoCaixaDia;
}

function DotFluxo({ cx, cy, payload }: DotFluxoProps) {
  if (!payload?.negativo || cx === undefined || cy === undefined) return null;
  return <Dot cx={cx} cy={cy} r={3} fill="var(--destructive)" />;
}

/**
 * Saldo projetado dia a dia (RF09, spec 010), com destaque visual para dias
 * em que o acumulado projetado fica negativo (RF11) — permite ver se o
 * saldo fica no vermelho antes de receber.
 */
export function FluxoCaixaDiarioChart({ dados }: FluxoCaixaDiarioChartProps) {
  if (dados.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhuma transação materializada neste horizonte ainda.
      </p>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={dados} margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
        <XAxis
          dataKey="data"
          tickFormatter={(valor: string) => formatarDataIso(valor).slice(0, 5)}
          tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
          axisLine={{ stroke: "var(--border)" }}
          tickLine={false}
          minTickGap={24}
        />
        <YAxis
          tickFormatter={(valor: number) => formatterMoeda.format(valor)}
          tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          width={80}
        />
        <Tooltip content={<TooltipFluxo />} />
        <ReferenceLine y={0} stroke="var(--destructive)" strokeDasharray="4 4" />
        <Line
          type="monotone"
          dataKey="saldo_projetado"
          stroke="var(--foreground)"
          strokeWidth={2}
          dot={<DotFluxo />}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

import type { ComparacaoCenario } from "@/hooks/use-simulador";
import { formatarMesLabel } from "@/lib/utils";

const CORES = ["var(--primary)", "#B79A5B", "#B7C9BC", "#8A9A93", "#C97B5F", "#6B8A9A"];

const formatterMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

type LinhaGrafico = Record<string, string | number>;

interface TooltipPayload {
  payload: LinhaGrafico;
}

function TooltipComparacao({
  active,
  payload,
  cenarios,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  cenarios: ComparacaoCenario[];
}) {
  if (!active || !payload?.length) return null;
  const dado = payload[0].payload;

  return (
    <div className="rounded-md border border-border bg-card-bg px-3 py-2 text-xs shadow-sm">
      <p className="font-medium text-ink">{formatarMesLabel(String(dado.mes_referencia))}</p>
      {cenarios.map(({ cenario }, indice) => (
        <p key={cenario.id} style={{ color: CORES[indice % CORES.length] }}>
          {cenario.nome}: {formatterMoeda.format(Number(dado[cenario.id] ?? 0))}
        </p>
      ))}
    </div>
  );
}

interface ComparacaoChartProps {
  cenarios: ComparacaoCenario[];
}

/** Saldo projetado mês a mês de múltiplos cenários salvos, lado a lado (RF09). */
export function ComparacaoChart({ cenarios }: ComparacaoChartProps) {
  if (cenarios.length === 0) {
    return (
      <p className="text-sm text-ink-muted-text">
        Selecione ao menos um cenário para comparar.
      </p>
    );
  }

  const mesesReferencia = cenarios[0]?.projecao.map((p) => p.mes_referencia) ?? [];
  const dadosGrafico = mesesReferencia.map((mes, indiceMes) => {
    const linha: Record<string, string | number> = { mes_referencia: mes };
    for (const { cenario, projecao } of cenarios) {
      linha[cenario.id] = projecao[indiceMes]?.saldo_cenario ?? 0;
    }
    return linha;
  });

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted-text">
        {cenarios.map(({ cenario }, indice) => (
          <span key={cenario.id} className="flex items-center gap-1">
            <span
              className="inline-block size-2 rounded-full"
              style={{ backgroundColor: CORES[indice % CORES.length] }}
            />
            {cenario.nome}
          </span>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={dadosGrafico} margin={{ top: 16, right: 8, bottom: 8, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="mes_referencia"
            tickFormatter={formatarMesLabel}
            tick={{ fill: "var(--ink-muted-text)", fontSize: 10 }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
            minTickGap={24}
          />
          <Tooltip
            content={<TooltipComparacao cenarios={cenarios} />}
            cursor={{ stroke: "var(--border)" }}
          />
          {cenarios.map(({ cenario }, indice) => (
            <Line
              key={cenario.id}
              type="monotone"
              dataKey={cenario.id}
              stroke={CORES[indice % CORES.length]}
              strokeWidth={2}
              dot={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

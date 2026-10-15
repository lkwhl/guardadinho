"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

import type { ComparacaoCenario } from "@/hooks/use-simulador";
import { formatarMesLabel } from "@/lib/utils";

/** Paleta categórica do DS em ordem fixa (spec 038, RF54) — funciona nos dois temas. */
const CORES = ["var(--data-1)", "var(--data-2)", "var(--data-3)", "var(--data-4)", "var(--data-5)", "var(--data-6)"];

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
    <div className="rounded-[12px] border border-border bg-surface-raised px-3 py-2 text-caption shadow-2">
      <p className="font-medium text-text-1">{formatarMesLabel(String(dado.mes_referencia))}</p>
      {cenarios.map(({ cenario }, indice) => (
        <p key={cenario.id} className="flex items-center gap-1.5 text-text-2">
          <span className="inline-block size-2.5 rounded-[3px]" style={{ backgroundColor: CORES[indice % CORES.length] }} />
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
      <p className="text-body-m text-text-3">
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
      <div className="flex flex-wrap items-center gap-4 text-caption text-text-3">
        {cenarios.map(({ cenario }, indice) => (
          <span key={cenario.id} className="flex items-center gap-1">
            <span
              className="inline-block size-2.5 rounded-[3px]"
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
            tick={{ fill: "var(--text-3)", fontSize: 12 }}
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

"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { DivergenciaOrigem } from "@/lib/queries/projecao";

const formatterPercentual = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 0,
  signDisplay: "exceptZero",
});

interface DivergenciaProjecaoListProps {
  divergencias: DivergenciaOrigem[];
}

interface TooltipPayload {
  payload: DivergenciaOrigem;
}

function TooltipDivergencia({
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
      <p className="font-medium text-ink">{dado.nome}</p>
      <p className="text-ink-muted-text">
        {formatterPercentual.format(dado.divergencia_percentual_media)}
      </p>
    </div>
  );
}

/**
 * Divergência percentual média entre valor confirmado e valor estimado
 * originalmente, por regra/fonte de tipo variável (RF10, spec 007 / RF02,
 * spec 008 — Recharts). Regras/fontes sem transação confirmada com
 * `valor_projetado` ficam de fora (RF11) — não aparecem aqui, sem erro.
 */
export function DivergenciaProjecaoList({ divergencias }: DivergenciaProjecaoListProps) {
  if (divergencias.length === 0) {
    return (
      <p className="text-sm text-ink-muted-text">
        Nenhuma regra ou fonte variável com transação confirmada suficiente
        para medir divergência ainda.
      </p>
    );
  }

  const altura = Math.max(120, divergencias.length * 44);

  return (
    <ResponsiveContainer width="100%" height={altura}>
      <BarChart
        data={divergencias}
        layout="vertical"
        margin={{ top: 8, right: 24, bottom: 8, left: 8 }}
      >
        <XAxis
          type="number"
          tickFormatter={(valor: number) => formatterPercentual.format(valor)}
          tick={{ fill: "var(--ink-muted-text)", fontSize: 10 }}
          axisLine={{ stroke: "var(--border)" }}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="nome"
          tick={{ fill: "var(--ink)", fontSize: 12 }}
          axisLine={false}
          tickLine={false}
          width={100}
        />
        <Tooltip content={<TooltipDivergencia />} cursor={{ fill: "var(--muted)" }} />
        <Bar dataKey="divergencia_percentual_media">
          {divergencias.map((divergencia) => (
            <Cell
              key={`${divergencia.origem_tipo}-${divergencia.origem_id}`}
              fill={
                divergencia.divergencia_percentual_media === 0
                  ? "var(--ink-muted)"
                  : divergencia.divergencia_percentual_media > 0
                    ? "var(--warn)"
                    : "var(--accent)"
              }
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

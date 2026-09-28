"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { DespesaConta } from "@/lib/queries/projecao";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const ORIGEM_LABEL: Record<DespesaConta["origem_tipo"], string> = {
  regra: "Conta recorrente",
  divida: "Dívida",
  avulsa: "Avulsa",
};

interface ContasRankingChartProps {
  contas: DespesaConta[];
}

interface TooltipPayload {
  payload: DespesaConta;
}

function TooltipConta({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) {
  if (!active || !payload?.length) return null;
  const conta = payload[0].payload;
  return (
    <div className="rounded-md border border-border bg-card-bg px-3 py-2 text-xs shadow-sm">
      <p className="font-medium text-ink">{conta.nome}</p>
      <p className="text-ink-muted-text">{ORIGEM_LABEL[conta.origem_tipo]}</p>
      <p className="text-ink-muted-text">{formatterMoeda.format(conta.valor)}</p>
    </div>
  );
}

/**
 * Contas individuais do mês (regras + dívidas) do maior para o menor valor
 * (RF01/RF02, spec 029). Série única: um só tom, dívidas em tom mais escuro
 * só como reforço — a origem vem no tooltip.
 */
export function ContasRankingChart({ contas }: ContasRankingChartProps) {
  if (contas.length === 0) {
    return (
      <p className="text-sm text-ink-muted-text">
        Nenhuma despesa neste mês ainda — clique em &quot;Gerar projeção&quot; na tela de
        Transações.
      </p>
    );
  }

  const altura = Math.max(120, contas.length * 36);

  return (
    <ResponsiveContainer width="100%" height={altura}>
      <BarChart data={contas} layout="vertical" margin={{ top: 8, right: 24, bottom: 8, left: 8 }}>
        <XAxis
          type="number"
          tickFormatter={(valor: number) => formatterMoeda.format(valor)}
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
          width={140}
        />
        <Tooltip content={<TooltipConta />} cursor={{ fill: "var(--muted)" }} />
        <Bar dataKey="valor" radius={[0, 4, 4, 0]}>
          {contas.map((conta) => (
            <Cell
              key={`${conta.origem_tipo}:${conta.origem_id}`}
              fill={conta.origem_tipo === "divida" ? "var(--primary)" : "var(--accent)"}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

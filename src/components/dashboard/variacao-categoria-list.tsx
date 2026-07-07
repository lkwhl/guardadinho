"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { VariacaoCategoria } from "@/lib/queries/projecao";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const formatterPercentual = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 0,
  signDisplay: "exceptZero",
});

interface VariacaoCategoriaListProps {
  variacoes: VariacaoCategoria[];
}

interface LinhaVariacao {
  categoria_nome: string;
  variacao: number;
  dado: VariacaoCategoria;
}

interface TooltipPayload {
  payload: LinhaVariacao;
}

function TooltipVariacao({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
}) {
  if (!active || !payload?.length) return null;
  const { dado } = payload[0].payload;

  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <p className="font-medium text-foreground">{dado.categoria_nome}</p>
      <p className="text-muted-foreground">{formatterMoeda.format(dado.valor_atual)}</p>
      {dado.media_movel !== null && (
        <p className="text-muted-foreground">
          Média móvel: {formatterMoeda.format(dado.media_movel)}
        </p>
      )}
      <p className="text-muted-foreground">
        {dado.variacao_percentual !== null
          ? formatterPercentual.format(dado.variacao_percentual)
          : "Sem histórico"}
      </p>
    </div>
  );
}

/**
 * Variação de gastos por categoria vs média móvel (RF17, spec 005 / RF02,
 * spec 008 — Recharts). Barra de alerta (destructive) quando o gasto está
 * acima da média; neutra quando abaixo ou sem histórico.
 */
export function VariacaoCategoriaList({ variacoes }: VariacaoCategoriaListProps) {
  if (variacoes.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">Nenhuma despesa neste mês.</p>
    );
  }

  const linhas: LinhaVariacao[] = variacoes.map((v) => ({
    categoria_nome: v.categoria_nome,
    variacao: v.variacao_percentual ?? 0,
    dado: v,
  }));

  const altura = Math.max(120, linhas.length * 44);

  return (
    <ResponsiveContainer width="100%" height={altura}>
      <BarChart
        data={linhas}
        layout="vertical"
        margin={{ top: 8, right: 24, bottom: 8, left: 8 }}
      >
        <XAxis
          type="number"
          tickFormatter={(valor: number) => formatterPercentual.format(valor)}
          tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
          axisLine={{ stroke: "var(--border)" }}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="categoria_nome"
          tick={{ fill: "var(--foreground)", fontSize: 12 }}
          axisLine={false}
          tickLine={false}
          width={100}
        />
        <Tooltip content={<TooltipVariacao />} cursor={{ fill: "var(--muted)" }} />
        <Bar dataKey="variacao">
          {linhas.map((linha) => (
            <Cell
              key={linha.categoria_nome}
              fill={
                linha.dado.variacao_percentual !== null && linha.dado.variacao_percentual > 0
                  ? "var(--destructive)"
                  : "var(--muted-foreground)"
              }
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

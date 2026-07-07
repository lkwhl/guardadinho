"use client";

import { Bar, BarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis } from "recharts";

const formatterPercentual = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 0,
  signDisplay: "exceptZero",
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

export interface SeriePercentualMensal {
  mes_referencia: string;
  valor: number | null;
}

interface PercentualMensalChartProps {
  titulo: string;
  dados: SeriePercentualMensal[];
  cor?: string;
}

interface TooltipPayload {
  payload: SeriePercentualMensal;
}

function TooltipPercentual({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
}) {
  if (!active || !payload?.length) return null;
  const dado = payload[0].payload;

  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <p className="font-medium text-foreground">{formatarMesLabel(dado.mes_referencia)}</p>
      <p className="text-muted-foreground">
        {dado.valor === null ? "Sem dado" : formatterPercentual.format(dado.valor)}
      </p>
    </div>
  );
}

/**
 * Gráfico de barras (Recharts) reutilizado pelos quatro indicadores
 * percentuais por mês do dashboard (carga tributária, taxa de poupança,
 * concentração de renda e confirmado vs. projetado — spec 007 / RF01 spec
 * 008). Meses sem dado (`valor = null`) ficam sem barra.
 */
export function PercentualMensalChart({
  titulo,
  dados,
  cor = "var(--foreground)",
}: PercentualMensalChartProps) {
  if (dados.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhuma transação materializada neste horizonte ainda.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-muted-foreground">{titulo}</h3>
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={dados} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
          <ReferenceLine y={0} stroke="var(--border)" />
          <XAxis
            dataKey="mes_referencia"
            tickFormatter={formatarMesLabel}
            tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
          />
          <Tooltip content={<TooltipPercentual />} cursor={{ fill: "var(--muted)" }} />
          <Bar dataKey="valor" fill={cor} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

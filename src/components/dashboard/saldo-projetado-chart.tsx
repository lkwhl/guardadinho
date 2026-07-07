"use client";

import {
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  type DotItemDotProps,
} from "recharts";

import type { SaldoMensal } from "@/lib/queries/projecao";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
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

interface SaldoProjetadoChartProps {
  dados: SaldoMensal[];
}

interface TooltipPayload {
  payload: SaldoMensal;
}

function TooltipSaldo({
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
      <p className="text-muted-foreground">{formatterMoeda.format(dado.saldo)}</p>
    </div>
  );
}

/** Gráfico de linha do saldo projetado por mês (RF01, spec 008 — Recharts). */
export function SaldoProjetadoChart({ dados }: SaldoProjetadoChartProps) {
  if (dados.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhuma transação materializada neste horizonte ainda.
      </p>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={dados} margin={{ top: 16, right: 8, bottom: 8, left: 8 }}>
        <ReferenceLine y={0} stroke="var(--border)" />
        <XAxis
          dataKey="mes_referencia"
          tickFormatter={formatarMesLabel}
          tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
          axisLine={{ stroke: "var(--border)" }}
          tickLine={false}
        />
        <Tooltip content={<TooltipSaldo />} />
        <Line
          type="linear"
          dataKey="saldo"
          stroke="var(--foreground)"
          strokeWidth={2}
          dot={(props: DotItemDotProps) => {
            const { cx, cy, payload, key } = props;
            const saldoMes = payload as SaldoMensal;
            if (cx === undefined || cy === undefined) return <g key={key} />;
            return (
              <circle
                key={key}
                cx={cx}
                cy={cy}
                r={3}
                fill={saldoMes.saldo < 0 ? "var(--destructive)" : "var(--foreground)"}
              />
            );
          }}
          activeDot={{ r: 4 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

"use client";

import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { ReservaProjetadaHorizonte, ReservaResultado } from "@/lib/queries/projecao";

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
  return `${MESES_ABREVIADOS[Number(mes) - 1]}/${ano}`;
}

interface ReservaProjetadaChartProps {
  reserva: ReservaResultado;
}

interface DadoBarra extends ReservaProjetadaHorizonte {
  label: string;
}

interface TooltipPayload {
  payload: DadoBarra;
}

function TooltipReserva({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) {
  if (!active || !payload?.length) return null;
  const dado = payload[0].payload;

  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <p className="font-medium text-foreground">
        {dado.horizonte_meses} meses (até {formatarMesLabel(dado.mes_final)})
      </p>
      <p className="text-muted-foreground">{formatterMoeda.format(dado.valor)}</p>
    </div>
  );
}

/**
 * Reserva acumulada projetada em 3/6/12 meses vs. reserva real acumulada até
 * agora (RF05-RF07, spec 010) — a linha tracejada marca o valor real, para
 * comparar visualmente se o ritmo está adiantado ou atrasado.
 */
export function ReservaProjetadaChart({ reserva }: ReservaProjetadaChartProps) {
  const dados: DadoBarra[] = reserva.projetada.map((p) => ({
    ...p,
    label: `${p.horizonte_meses}m`,
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={dados} margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          axisLine={{ stroke: "var(--border)" }}
          tickLine={false}
        />
        <YAxis
          tickFormatter={(valor: number) => formatterMoeda.format(valor)}
          tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          width={80}
        />
        <Tooltip content={<TooltipReserva />} cursor={{ fill: "var(--muted)" }} />
        <ReferenceLine
          y={reserva.real_acumulada}
          stroke="var(--foreground)"
          strokeDasharray="4 4"
          label={{
            value: `Real: ${formatterMoeda.format(reserva.real_acumulada)}`,
            position: "insideTopRight",
            fill: "var(--foreground)",
            fontSize: 11,
          }}
        />
        <Bar dataKey="valor" fill="var(--muted-foreground)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

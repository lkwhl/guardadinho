"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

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

interface DividasRecorrentesChartProps {
  dados: SaldoMensal[];
}

interface DadoGrafico {
  mes_referencia: string;
  divida: number;
  recorrente: number;
}

interface TooltipPayload {
  payload: DadoGrafico;
}

function TooltipDividasRecorrentes({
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
      <p className="font-medium text-ink">{formatarMesLabel(dado.mes_referencia)}</p>
      <p className="text-ink-muted-text">Dívidas: {formatterMoeda.format(dado.divida)}</p>
      <p className="text-ink-muted-text">
        Recorrentes: {formatterMoeda.format(dado.recorrente)}
      </p>
    </div>
  );
}

/** Total (pago + projetado) de dívidas vs. contas recorrentes por mês, ao longo do
 * horizonte de 12 meses do dashboard (RF03/RF06, spec 021). */
export function DividasRecorrentesChart({ dados }: DividasRecorrentesChartProps) {
  if (dados.length === 0) {
    return (
      <p className="text-sm text-ink-muted-text">
        Nenhuma transação materializada neste horizonte ainda — clique em
        &quot;Gerar projeção&quot; na tela de Transações.
      </p>
    );
  }

  const dadosGrafico: DadoGrafico[] = dados.map((mes) => ({
    mes_referencia: mes.mes_referencia,
    divida: mes.despesas_dividas_pagas + mes.despesas_dividas_projetadas,
    recorrente: mes.despesas_recorrentes_pagas + mes.despesas_recorrentes_projetadas,
  }));

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-4 text-xs text-ink-muted-text">
        <span className="flex items-center gap-1">
          <span className="inline-block size-2 rounded-full bg-primary" />
          Dívidas
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block size-2 rounded-full bg-[#B7C9BC]" />
          Contas recorrentes
        </span>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={dadosGrafico} margin={{ top: 16, right: 8, bottom: 8, left: 8 }}>
          <XAxis
            dataKey="mes_referencia"
            tickFormatter={formatarMesLabel}
            tick={{ fill: "var(--ink-muted-text)", fontSize: 10 }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
          />
          <Tooltip
            content={<TooltipDividasRecorrentes />}
            cursor={{ fill: "var(--muted)" }}
          />
          <Bar dataKey="divida" fill="var(--primary)" />
          <Bar dataKey="recorrente" fill="#B7C9BC" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

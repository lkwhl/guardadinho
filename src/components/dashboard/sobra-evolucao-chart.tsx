"use client";

import {
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";

import type { MesDashboard, PeriodoMes } from "@/lib/queries/dashboard";
import { formatarMesLabel } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

interface PontoSobra {
  mes_referencia: string;
  realizado: number | null;
  previsto: number | null;
  periodo: PeriodoMes;
}

/** "Out de 2026" → "Out/26", para caber 25 meses no eixo. */
function formatarMesCurto(mesReferencia: string) {
  return `${formatarMesLabel(mesReferencia).slice(0, 3)}/${mesReferencia.slice(2, 4)}`;
}

/**
 * Passado = sobra realizada (linha sólida); atual + futuro = sobra prevista
 * (tracejada). O último mês passado com dados também entra na série prevista
 * só para ligar as duas linhas. Mês sem dados vira lacuna (RF05/RF07).
 */
function montarPontos(meses: MesDashboard[]): PontoSobra[] {
  const pontos = meses.map((mes) => ({
    mes_referencia: mes.mes_referencia,
    realizado: mes.periodo === "passado" && !mes.sem_dados ? mes.sobra_realizada : null,
    previsto: mes.periodo !== "passado" && !mes.sem_dados ? mes.sobra_prevista : null,
    periodo: mes.periodo,
  }));

  const indiceAtual = meses.findIndex((mes) => mes.periodo === "atual");
  const ultimoPassado = pontos[indiceAtual - 1];
  const atual = pontos[indiceAtual];
  if (ultimoPassado && atual && ultimoPassado.realizado !== null && atual.previsto !== null) {
    ultimoPassado.previsto = ultimoPassado.realizado;
  }
  return pontos;
}

function TooltipSobra({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: PontoSobra }[];
}) {
  if (!active || !payload?.length) return null;
  const ponto = payload[0].payload;
  const valor = ponto.realizado ?? ponto.previsto;

  return (
    <div className="rounded-md border border-border bg-card-bg px-3 py-2 text-xs shadow-sm">
      <p className="font-medium text-ink">{formatarMesLabel(ponto.mes_referencia)}</p>
      <p className="text-ink-muted-text">
        {valor === null
          ? ponto.periodo === "passado"
            ? "Sem registros"
            : "Sem projeção"
          : `${ponto.realizado !== null ? "Sobrou" : "Sobra prevista"} ${formatterMoeda.format(valor)}`}
      </p>
    </div>
  );
}

/** Evolução da sobra mensal: 12 meses passados, atual e 12 futuros (RF11, spec 033). */
export function SobraEvolucaoChart({
  meses,
  mesAtual,
}: {
  meses: MesDashboard[];
  mesAtual: string;
}) {
  const pontos = montarPontos(meses);

  return (
    <div className="space-y-2">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={pontos} margin={{ top: 16, right: 8, bottom: 8, left: 8 }}>
          <ReferenceLine y={0} stroke="var(--border)" />
          <ReferenceLine
            x={mesAtual}
            stroke="var(--ink-muted-text)"
            strokeDasharray="2 4"
            label={{ value: "Hoje", position: "top", fill: "var(--ink-muted-text)", fontSize: 10 }}
          />
          <XAxis
            minTickGap={16}
            dataKey="mes_referencia"
            tickFormatter={formatarMesCurto}
            tick={{ fill: "var(--ink-muted-text)", fontSize: 10 }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
            interval="preserveStartEnd"
          />
          {/* filterNull={false}: meses sem dados também mostram tooltip (RF05/RF07). */}
          <Tooltip content={<TooltipSobra />} filterNull={false} />
          <Line
            type="linear"
            dataKey="realizado"
            stroke="var(--accent)"
            strokeWidth={2}
            dot={{ r: 2.5, fill: "var(--accent)" }}
            activeDot={{ r: 4 }}
            connectNulls={false}
            isAnimationActive={false}
          />
          <Line
            type="linear"
            dataKey="previsto"
            stroke="var(--accent)"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={{ r: 2.5, fill: "var(--card-bg)", stroke: "var(--accent)" }}
            activeDot={{ r: 4 }}
            connectNulls={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
      <div className="flex gap-4 text-xs text-ink-muted-text">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 bg-accent" /> Realizado
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-4 border-t-2 border-dashed border-accent" /> Previsto
        </span>
      </div>
    </div>
  );
}

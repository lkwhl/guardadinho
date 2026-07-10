"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

import type { ComprometidoLivreMes } from "@/lib/queries/projecao";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const formatterPercentual = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 0,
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

interface ComprometidoLivreCardProps {
  dados: ComprometidoLivreMes[];
}

interface TooltipPayload {
  payload: ComprometidoLivreMes;
}

function TooltipComprometido({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) {
  if (!active || !payload?.length) return null;
  const dado = payload[0].payload;

  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <p className="font-medium text-foreground">{formatarMesLabel(dado.mes_referencia)}</p>
      <p className="text-muted-foreground">
        Comprometido: {formatterMoeda.format(dado.comprometido)}
        {dado.percentual_comprometido !== null &&
          ` (${formatterPercentual.format(dado.percentual_comprometido)})`}
      </p>
      <p className={dado.livre < 0 ? "text-destructive" : "text-muted-foreground"}>
        Livre: {formatterMoeda.format(dado.livre)}
      </p>
    </div>
  );
}

/**
 * Quanto da renda do mês já está comprometido (dívidas + contas fixas) vs.
 * quanto sobra livre (RF02-RF04, spec 010) — barras empilhadas, mesmo
 * padrão de `ComposicaoDespesasChart`.
 */
export function ComprometidoLivreCard({ dados }: ComprometidoLivreCardProps) {
  if (dados.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhuma transação materializada neste horizonte ainda.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="inline-block size-2 rounded-full bg-foreground" />
          Comprometido
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block size-2 rounded-full bg-muted-foreground" />
          Livre
        </span>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={dados} margin={{ top: 16, right: 8, bottom: 8, left: 8 }}>
          <XAxis
            dataKey="mes_referencia"
            tickFormatter={formatarMesLabel}
            tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
          />
          <Tooltip content={<TooltipComprometido />} cursor={{ fill: "var(--muted)" }} />
          <Bar dataKey="comprometido" stackId="comprometido-livre" fill="var(--foreground)" />
          <Bar dataKey="livre" stackId="comprometido-livre" fill="var(--muted-foreground)" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

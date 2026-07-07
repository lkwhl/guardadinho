"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { SaldoMensal } from "@/lib/queries/projecao";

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

const PALETA = [
  { cor: "var(--foreground)", opacidade: 1 },
  { cor: "var(--muted-foreground)", opacidade: 1 },
  { cor: "var(--destructive)", opacidade: 1 },
  { cor: "var(--destructive)", opacidade: 0.6 },
  { cor: "var(--foreground)", opacidade: 0.6 },
  { cor: "var(--muted-foreground)", opacidade: 0.6 },
];

interface DespesasPorCategoriaComposicaoProps {
  dados: SaldoMensal[];
}

interface LinhaPivotada {
  mes_referencia: string;
  [categoriaId: string]: string | number;
}

interface TooltipEntry {
  dataKey?: string | number | ((obj: LinhaPivotada) => unknown);
  value?: number | string | readonly (number | string)[];
  payload?: LinhaPivotada;
}

/**
 * Distribuição percentual das despesas por categoria, mês a mês (RF04,
 * spec 007 / RF01, spec 008 — Recharts). O dado da API vem no formato
 * "lista de categorias por mês"; este componente pivota para o formato
 * largo (uma chave por categoria) que o Recharts espera, sem alterar a
 * query (RF04 da spec 008).
 */
export function DespesasPorCategoriaComposicao({ dados }: DespesasPorCategoriaComposicaoProps) {
  const temAlgumaDespesa = dados.some((d) => d.despesas_por_categoria.length > 0);

  if (dados.length === 0 || !temAlgumaDespesa) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhuma despesa materializada neste horizonte ainda.
      </p>
    );
  }

  const categoriasOrdenadas = Array.from(
    new Set(dados.flatMap((d) => d.despesas_por_categoria.map((c) => c.categoria_id)))
  );
  const nomePorCategoria = new Map(
    dados.flatMap((d) => d.despesas_por_categoria.map((c) => [c.categoria_id, c.categoria_nome] as const))
  );
  const corPorCategoria = new Map(
    categoriasOrdenadas.map((id, i) => [id, PALETA[i % PALETA.length]])
  );

  const linhas: LinhaPivotada[] = dados.map((d) => {
    const linha: LinhaPivotada = { mes_referencia: d.mes_referencia };
    for (const categoria of d.despesas_por_categoria) {
      linha[categoria.categoria_id] = categoria.percentual;
    }
    return linha;
  });

  function tooltipComposicaoCategoria({
    active,
    payload,
  }: {
    active?: boolean;
    payload?: readonly TooltipEntry[];
  }) {
    if (!active || !payload?.length) return null;
    const mes = payload[0].payload?.mes_referencia ?? "";

    return (
      <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-sm">
        <p className="font-medium text-foreground">{formatarMesLabel(mes)}</p>
        {payload.map((entrada) => {
          const categoriaId = String(entrada.dataKey);
          return (
            <p key={categoriaId} className="text-muted-foreground">
              {nomePorCategoria.get(categoriaId)}:{" "}
              {formatterPercentual.format(Number(entrada.value))}
            </p>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        {categoriasOrdenadas.map((id) => (
          <span key={id} className="flex items-center gap-1">
            <span
              className="inline-block size-2 rounded-full"
              style={{
                backgroundColor: corPorCategoria.get(id)?.cor,
                opacity: corPorCategoria.get(id)?.opacidade,
              }}
            />
            {nomePorCategoria.get(id)}
          </span>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={linhas} margin={{ top: 16, right: 8, bottom: 8, left: 8 }}>
          <XAxis
            dataKey="mes_referencia"
            tickFormatter={formatarMesLabel}
            tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 1]}
            tickFormatter={(valor: number) => formatterPercentual.format(valor)}
            tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <Tooltip content={tooltipComposicaoCategoria} cursor={{ fill: "var(--muted)" }} />
          {categoriasOrdenadas.map((id) => {
            const paleta = corPorCategoria.get(id);
            return (
              <Bar
                key={id}
                dataKey={id}
                stackId="composicao"
                fill={paleta?.cor}
                fillOpacity={paleta?.opacidade}
              />
            );
          })}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

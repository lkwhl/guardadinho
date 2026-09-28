"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { MAX_FATIAS, PALETA_CATEGORICA } from "@/components/dashboard/paleta-categorica";
import type { DespesaCategoria } from "@/lib/queries/projecao";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const formatterPercentual = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 0,
});

interface Fatia {
  nome: string;
  valor: number;
  percentual: number;
}

interface DespesasCategoriaPizzaProps {
  categorias: DespesaCategoria[];
}

interface TooltipPayload {
  payload: Fatia;
}

function TooltipFatia({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) {
  if (!active || !payload?.length) return null;
  const fatia = payload[0].payload;
  return (
    <div className="rounded-md border border-border bg-card-bg px-3 py-2 text-xs shadow-sm">
      <p className="font-medium text-ink">{fatia.nome}</p>
      <p className="text-ink-muted-text">
        {formatterMoeda.format(fatia.valor)} · {formatterPercentual.format(fatia.percentual)}
      </p>
    </div>
  );
}

/** Acima de MAX_FATIAS categorias, as menores viram "Outras" (RF04, spec 029). */
export function agruparFatias(categorias: DespesaCategoria[]): Fatia[] {
  const ordenadas = [...categorias].sort((a, b) => b.valor - a.valor);
  if (ordenadas.length <= MAX_FATIAS) {
    return ordenadas.map((c) => ({ nome: c.categoria_nome, valor: c.valor, percentual: c.percentual }));
  }
  const principais = ordenadas.slice(0, MAX_FATIAS - 1);
  const resto = ordenadas.slice(MAX_FATIAS - 1);
  return [
    ...principais.map((c) => ({ nome: c.categoria_nome, valor: c.valor, percentual: c.percentual })),
    {
      nome: "Outras",
      valor: resto.reduce((s, c) => s + c.valor, 0),
      percentual: resto.reduce((s, c) => s + c.percentual, 0),
    },
  ];
}

/** Distribuição da despesa do mês por categoria em donut (RF03, spec 029). */
export function DespesasCategoriaPizza({ categorias }: DespesasCategoriaPizzaProps) {
  const fatias = agruparFatias(categorias);

  if (fatias.length === 0) {
    return (
      <p className="text-sm text-ink-muted-text">
        Nenhuma despesa neste mês ainda — clique em &quot;Gerar projeção&quot; na tela de
        Transações.
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 min-[980px]:flex-row">
      <ResponsiveContainer width="100%" height={240}>
        <PieChart>
          <Tooltip content={<TooltipFatia />} />
          <Pie
            data={fatias}
            dataKey="valor"
            nameKey="nome"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={2}
            stroke="var(--card-bg)"
            strokeWidth={2}
          >
            {fatias.map((fatia, i) => (
              <Cell key={fatia.nome} fill={PALETA_CATEGORICA[i]} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <ul className="w-full space-y-1.5 text-xs min-[980px]:w-[220px]">
        {fatias.map((fatia, i) => (
          <li key={fatia.nome} className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 text-ink">
              <span
                className="inline-block size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: PALETA_CATEGORICA[i] }}
              />
              <span className="truncate">{fatia.nome}</span>
            </span>
            <span className="shrink-0 text-ink-muted-text">
              {formatterPercentual.format(fatia.percentual)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

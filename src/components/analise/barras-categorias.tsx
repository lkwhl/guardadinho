import { agruparCategorias } from "@/lib/analise";
import { formatarMoeda } from "@/lib/formatacao";
import type { DespesaCategoria } from "@/lib/queries/projecao";
import { cn } from "@/lib/utils";

/**
 * Paleta categórica do DS em ordem fixa (`--data-1..6`, spec 029 ADR-003 →
 * spec 038): nunca ciclar; acima de 6 categorias o resto vira "Outras",
 * em neutro.
 */
export const CLASSES_PALETA = [
  "bg-data-1",
  "bg-data-2",
  "bg-data-3",
  "bg-data-4",
  "bg-data-5",
  "bg-data-6",
] as const;

const percentual = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 });

/**
 * Despesas por categoria em barras horizontais (spec 038, RF56, ADR-005):
 * nome, valor em R$ e proporção em texto em cada linha (RF62).
 */
export function BarrasCategorias({
  categorias,
  className,
}: {
  categorias: DespesaCategoria[];
  className?: string;
}) {
  const barras = agruparCategorias(categorias);
  const maior = Math.max(...barras.map((b) => b.valor), 0) || 1;

  return (
    <ul className={cn("flex flex-col gap-3.5", className)}>
      {barras.map((barra) => {
        const cor = barra.cor === null ? "bg-border-strong" : CLASSES_PALETA[barra.cor];
        return (
          <li key={barra.nome} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-body-m">
              <span className="flex min-w-0 items-center gap-2 text-text-1">
                <span aria-hidden className={cn("size-2.5 shrink-0 rounded-[3px]", cor)} />
                <span className="truncate">{barra.nome}</span>
              </span>
              <span className="valor shrink-0 whitespace-nowrap">
                <strong className="font-semibold text-text-1">{formatarMoeda(barra.valor)}</strong>{" "}
                <span className="text-text-3">{percentual.format(barra.percentual)}</span>
              </span>
            </div>
            <div aria-hidden className="h-2 overflow-hidden rounded-[4px] bg-divider">
              <div
                className={cn("h-full rounded-[4px]", cor)}
                style={{ width: `${Math.max(2, (barra.valor / maior) * 100)}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

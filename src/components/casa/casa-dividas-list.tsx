import Link from "next/link";

import type { DividaCasa } from "@/lib/queries/casa";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** Dívidas da Casa, só listagem — ações ficam em Dívidas (spec 036, RF05). */
export function CasaDividasList({ dividas }: { dividas: DividaCasa[] }) {
  if (dividas.length === 0) {
    return <p className="text-sm text-ink-muted-text">Nenhuma dívida da casa em aberto.</p>;
  }

  return (
    <div className="space-y-3">
      <ul className="divide-y divide-divider">
        {dividas.map((divida) => (
          <li key={divida.id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{divida.nome}</p>
              <p className="text-xs text-ink-muted-text">
                {divida.categoria_nome} · {divida.parcelas_pagas}/{divida.quantidade_parcelas}{" "}
                parcelas
              </p>
            </div>
            <span className="shrink-0 text-sm font-semibold text-ink">
              {formatterMoeda.format(divida.valor_parcela)}/mês
            </span>
          </li>
        ))}
      </ul>
      <Link href="/dividas" className="text-sm font-medium text-accent-soft-text hover:underline">
        Gerenciar em Dívidas
      </Link>
    </div>
  );
}

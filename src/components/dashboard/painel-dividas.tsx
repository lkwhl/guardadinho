import { DividasQuitacaoList } from "@/components/dashboard/dividas-quitacao-list";
import type { DividaComStatus } from "@/lib/queries/dividas";
import type { ResumoDashboard } from "@/lib/queries/dashboard";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function Indicador({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-[10px] bg-muted px-4 py-3">
      <p className="text-xs text-ink-muted-text">{rotulo}</p>
      <p className="mt-0.5 font-serif text-xl font-semibold text-ink">{valor}</p>
    </div>
  );
}

/**
 * Painel de dívidas (RF12-RF14, spec 033): quitadas, montante quitado (com o
 * ajuste de parcelas da spec 032, ADR-005), parcelas do mês atual e a lista
 * das dívidas em aberto — que mostra estado vazio sem esconder os
 * indicadores.
 */
export function PainelDividas({
  indicadores,
  parcelasMesAtual,
  dividas,
}: {
  indicadores: ResumoDashboard["dividas"];
  parcelasMesAtual: number;
  dividas: DividaComStatus[];
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 min-[980px]:grid-cols-3">
        <Indicador
          rotulo="Dívidas quitadas"
          valor={String(indicadores.quitadas)}
        />
        <Indicador
          rotulo="Montante quitado"
          valor={formatterMoeda.format(indicadores.montante_quitado)}
        />
        <Indicador
          rotulo="Parcelas neste mês"
          valor={formatterMoeda.format(parcelasMesAtual)}
        />
      </div>
      <DividasQuitacaoList dividas={dividas} />
    </div>
  );
}

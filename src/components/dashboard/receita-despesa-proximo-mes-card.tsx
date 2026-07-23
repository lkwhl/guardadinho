import type { SaldoMensal } from "@/lib/queries/projecao";
import { formatarMesLabel } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

interface ReceitaDespesaProximoMesCardProps {
  saldoProximoMes: SaldoMensal | null;
}

/** Receita líquida e despesa total esperadas do próximo mês, lado a lado (RF02, spec 015). */
export function ReceitaDespesaProximoMesCard({
  saldoProximoMes,
}: ReceitaDespesaProximoMesCardProps) {
  if (!saldoProximoMes) {
    return (
      <div className="rounded-[14px] border border-border bg-card-bg p-6">
        <p className="text-sm text-ink-muted-text">
          Gere a projeção para ver o próximo mês.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[14px] border border-border bg-card-bg p-6">
      <p className="text-[13px] text-ink-muted-text">
        Esperado — {formatarMesLabel(saldoProximoMes.mes_referencia)}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-4">
        <div>
          <p className="text-[13px] text-ink-muted-text">Receita líquida</p>
          <p className="font-serif text-[22px] font-semibold text-ink">
            {formatterMoeda.format(saldoProximoMes.receita)}
          </p>
        </div>
        <div>
          <p className="text-[13px] text-ink-muted-text">Despesa total</p>
          <p className="font-serif text-[22px] font-semibold text-ink">
            {formatterMoeda.format(saldoProximoMes.despesa)}
          </p>
        </div>
      </div>
    </div>
  );
}

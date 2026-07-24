import type { SaldoMensal } from "@/lib/queries/projecao";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

interface DividasRecorrentesPagoCardProps {
  mes: SaldoMensal | null;
}

/** Pago no mês atual — dívidas vs. contas recorrentes (RF01/RF02, spec 022). */
export function DividasRecorrentesPagoCard({ mes }: DividasRecorrentesPagoCardProps) {
  const semDado =
    !mes || mes.despesas_dividas_pagas + mes.despesas_recorrentes_pagas === 0;

  if (semDado) {
    return (
      <div className="rounded-[14px] border border-border bg-card-bg p-6">
        <p className="text-sm text-ink-muted-text">
          Nenhuma despesa de dívida ou conta recorrente paga este mês ainda.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[14px] border border-border bg-card-bg p-6">
      <p className="mb-4 text-[13px] text-ink-muted-text">Pago este mês</p>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-[13px] text-ink-muted-text">Dívidas</p>
          <p className="font-serif text-xl font-semibold text-ink">
            {formatterMoeda.format(mes.despesas_dividas_pagas)}
          </p>
        </div>
        <div>
          <p className="text-[13px] text-ink-muted-text">Contas recorrentes</p>
          <p className="font-serif text-xl font-semibold text-ink">
            {formatterMoeda.format(mes.despesas_recorrentes_pagas)}
          </p>
        </div>
      </div>
    </div>
  );
}

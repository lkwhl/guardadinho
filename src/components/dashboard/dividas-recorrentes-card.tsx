import type { SaldoMensal } from "@/lib/queries/projecao";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

interface DividasRecorrentesCardProps {
  mes: SaldoMensal | null;
}

/** Pago vs. projetado do mês atual, dívidas vs. contas recorrentes (RF01/RF02, spec 021). */
export function DividasRecorrentesCard({ mes }: DividasRecorrentesCardProps) {
  const semDado =
    !mes ||
    mes.despesas_dividas_pagas +
      mes.despesas_dividas_projetadas +
      mes.despesas_recorrentes_pagas +
      mes.despesas_recorrentes_projetadas ===
      0;

  if (semDado) {
    return (
      <div className="rounded-[14px] border border-border bg-card-bg p-6">
        <p className="text-sm text-ink-muted-text">
          Nenhuma transação de dívida ou conta recorrente materializada para este mês
          ainda — clique em &quot;Gerar projeção&quot; na tela de Transações.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[14px] border border-border bg-card-bg p-6">
      <p className="mb-4 text-[13px] text-ink-muted-text">
        Dívidas vs. contas recorrentes — mês atual
      </p>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-[13px] text-ink-muted-text">Dívidas</p>
          <p className="font-serif text-xl font-semibold text-ink">
            {formatterMoeda.format(mes.despesas_dividas_pagas)}
          </p>
          <p className="text-xs text-ink-muted-text">pago</p>
          <p className="mt-2 font-serif text-xl font-semibold text-ink">
            {formatterMoeda.format(mes.despesas_dividas_projetadas)}
          </p>
          <p className="text-xs text-ink-muted-text">projetado</p>
        </div>
        <div>
          <p className="text-[13px] text-ink-muted-text">Contas recorrentes</p>
          <p className="font-serif text-xl font-semibold text-ink">
            {formatterMoeda.format(mes.despesas_recorrentes_pagas)}
          </p>
          <p className="text-xs text-ink-muted-text">pago</p>
          <p className="mt-2 font-serif text-xl font-semibold text-ink">
            {formatterMoeda.format(mes.despesas_recorrentes_projetadas)}
          </p>
          <p className="text-xs text-ink-muted-text">projetado</p>
        </div>
      </div>
    </div>
  );
}

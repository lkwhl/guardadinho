import type { SaldoMensal } from "@/lib/queries/projecao";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

interface DividasRecorrentesProjetadoCardProps {
  mes: SaldoMensal | null;
}

/** Projetado para o mês seguinte — dívidas vs. contas recorrentes (RF03/RF04/RF05,
 * spec 022). `mes` já vem `null` quando o mês seguinte não tem projeção materializada
 * (mesmo padrão de `proximoMesVazio` já usado por `SaldoDestaqueCard`). */
export function DividasRecorrentesProjetadoCard({
  mes,
}: DividasRecorrentesProjetadoCardProps) {
  const semDado =
    !mes || mes.despesas_dividas_projetadas + mes.despesas_recorrentes_projetadas === 0;

  if (semDado) {
    return (
      <div className="rounded-[14px] border border-border bg-card-bg p-6">
        <p className="text-sm text-ink-muted-text">
          Gere a projeção para ver dívidas e contas recorrentes do mês que vem.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[14px] border border-border bg-card-bg p-6">
      <p className="mb-4 text-[13px] text-ink-muted-text">Projetado para o mês que vem</p>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-[13px] text-ink-muted-text">Dívidas</p>
          <p className="font-serif text-xl font-semibold text-ink">
            {formatterMoeda.format(mes.despesas_dividas_projetadas)}
          </p>
        </div>
        <div>
          <p className="text-[13px] text-ink-muted-text">Contas recorrentes</p>
          <p className="font-serif text-xl font-semibold text-ink">
            {formatterMoeda.format(mes.despesas_recorrentes_projetadas)}
          </p>
        </div>
      </div>
    </div>
  );
}

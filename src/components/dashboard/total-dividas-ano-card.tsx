const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

interface TotalDividasAnoCardProps {
  total: number;
}

/** Total de despesas de dívidas (pagas + projetadas) nos 12 meses do horizonte a
 * partir do mês atual (RF04/RF05, spec 021) — card de valor único, sem gráfico
 * (mesmo padrão do ADR-034 do PRD). */
export function TotalDividasAnoCard({ total }: TotalDividasAnoCardProps) {
  return (
    <div className="rounded-[14px] border border-border bg-card-bg p-6">
      <p className="text-[13px] text-ink-muted-text">Total em dívidas nos próximos 12 meses</p>
      <p className="font-serif text-[30px] font-semibold text-ink">
        {formatterMoeda.format(total)}
      </p>
    </div>
  );
}

import type { AcumuladoAno } from "@/lib/queries/projecao";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

interface AcumuladoAnoCardProps {
  acumulado: AcumuladoAno;
}

/** Retrospecto do ano corrente, só transações reais confirmadas (RF12, spec 007). */
export function AcumuladoAnoCard({ acumulado }: AcumuladoAnoCardProps) {
  const positivo = acumulado.saldo >= 0;

  return (
    <div className="rounded-[14px] border border-border bg-card-bg p-6">
      <p className="text-[13px] text-ink-muted-text">Acumulado de {acumulado.ano}</p>
      <p
        className={
          positivo
            ? "font-serif text-[30px] font-semibold text-ink"
            : "font-serif text-[30px] font-semibold text-warn"
        }
      >
        {formatterMoeda.format(acumulado.saldo)}
      </p>
      <p className="mt-2.5 text-[13px] text-ink-muted-text">
        Receita {formatterMoeda.format(acumulado.receita)} − despesa{" "}
        {formatterMoeda.format(acumulado.despesa)}
      </p>
    </div>
  );
}

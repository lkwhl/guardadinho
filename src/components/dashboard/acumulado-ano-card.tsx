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
    <div className="rounded-md border border-border p-6">
      <p className="text-sm text-muted-foreground">Acumulado de {acumulado.ano}</p>
      <p
        className={
          positivo
            ? "text-2xl font-semibold text-foreground"
            : "text-2xl font-semibold text-destructive"
        }
      >
        {formatterMoeda.format(acumulado.saldo)}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Receita {formatterMoeda.format(acumulado.receita)} − despesa{" "}
        {formatterMoeda.format(acumulado.despesa)}
      </p>
    </div>
  );
}

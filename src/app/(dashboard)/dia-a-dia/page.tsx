"use client";

import { useDiaADia } from "@/hooks/use-dia-a-dia";
import type { CicloGasto } from "@/lib/queries/dia-a-dia";
import { cn, formatarDataIso } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function CicloCard({ ciclo }: { ciclo: CicloGasto }) {
  const atual = ciclo.rotulo === "atual";
  const negativo = ciclo.disponivel < 0;
  const ultimoDia = formatarDataIso(ciclo.fim).slice(0, 5);

  return (
    <div
      className={cn(
        "rounded-2xl px-7 py-7",
        atual ? "relative overflow-hidden bg-primary" : "border border-border bg-card-bg"
      )}
    >
      {atual && (
        <div className="pointer-events-none absolute -right-16 -top-24 size-[220px] rounded-full bg-accent/[0.18]" />
      )}
      <p className={cn("relative text-[13px]", atual ? "text-nav-inactive" : "text-ink-muted-text")}>
        {atual
          ? `Por dia até ${ultimoDia} — ${ciclo.dias_restantes} dia(s) restante(s)`
          : `Próximo ciclo: ${formatarDataIso(ciclo.inicio).slice(0, 5)} a ${ultimoDia} — ${ciclo.dias} dias`}
      </p>
      <p
        className={cn(
          "relative font-serif font-semibold",
          atual ? "text-[44px]" : "text-[30px]",
          negativo ? "text-warn" : atual ? "text-primary-foreground" : "text-ink"
        )}
      >
        {formatterMoeda.format(ciclo.por_dia)}
      </p>
      <p className={cn("relative mt-2.5 text-sm", atual ? "text-nav-inactive" : "text-ink-muted-text")}>
        Receita {formatterMoeda.format(ciclo.receita)} − contas {formatterMoeda.format(ciclo.contas)}{" "}
        = {formatterMoeda.format(ciclo.disponivel)} no ciclo
      </p>
      {negativo && (
        <p className={cn("relative mt-1 text-[13px]", atual ? "text-nav-inactive" : "text-ink-muted-text")}>
          As contas superam a receita deste ciclo — confira se a projeção do mês foi gerada.
        </p>
      )}
    </div>
  );
}

/** Quanto dá para gastar por dia até o próximo salário, e no ciclo seguinte (spec 031). */
export default function DiaADiaPage() {
  const { data, isLoading, error } = useDiaADia();

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div>
        <h1 className="font-serif text-[26px] font-semibold text-ink">Dia a dia</h1>
        <p className="mt-1 text-sm text-ink-muted-text">
          Receita do ciclo menos as contas com vencimento no ciclo, dividido pelos dias até
          o próximo recebimento. É o orçamento planejado — gastos avulsos não entram no app.
        </p>
      </div>

      {isLoading && <p className="text-sm text-ink-muted-text">Calculando...</p>}
      {error && <p className="text-sm text-destructive">{error.message}</p>}

      {data && (
        <div className="grid gap-4 min-[980px]:grid-cols-[1.3fr_1fr]">
          {data.ciclos.map((ciclo) => (
            <CicloCard key={ciclo.rotulo} ciclo={ciclo} />
          ))}
        </div>
      )}
    </div>
  );
}

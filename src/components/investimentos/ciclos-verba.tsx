import type { CicloVerba } from "@/lib/queries/investimentos";
import { cn, formatarDataIso } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function periodo(ciclo: CicloVerba) {
  return `${formatarDataIso(ciclo.inicio).slice(0, 5)} a ${formatarDataIso(ciclo.fim).slice(0, 5)}`;
}

function CicloAtualCard({ ciclo }: { ciclo: CicloVerba }) {
  const deficit = ciclo.sobra_para_guardar < 0;

  return (
    <div className="relative overflow-hidden rounded-2xl bg-primary px-7 py-7">
      <div className="pointer-events-none absolute -right-16 -top-24 size-[220px] rounded-full bg-accent/[0.18]" />
      <p className="relative text-[13px] text-nav-inactive">
        Por dia até {formatarDataIso(ciclo.fim).slice(0, 5)} — {ciclo.dias_restantes}{" "}
        {ciclo.dias_restantes === 1 ? "dia restante" : "dias restantes"}
      </p>
      <p className="relative font-serif text-[44px] font-semibold text-primary-foreground">
        {formatterMoeda.format(ciclo.por_dia)}
      </p>
      <p className="relative mt-2.5 text-sm text-nav-inactive">
        Verba de {formatterMoeda.format(ciclo.verba)} no ciclo {periodo(ciclo)}
      </p>
      <p className="relative mt-1 text-sm text-nav-inactive">
        Receita {formatterMoeda.format(ciclo.receita)} − contas{" "}
        {formatterMoeda.format(ciclo.contas)} − verba ={" "}
        <span className={deficit ? "text-warn" : "text-primary-foreground"}>
          {formatterMoeda.format(ciclo.sobra_para_guardar)}
        </span>{" "}
        {deficit ? "de déficit" : "para guardar"}
      </p>
    </div>
  );
}

/**
 * Ciclos da verba mensal (spec 037, RF17–RF19): o atual em destaque, os 11
 * seguintes em lista e o total que dá para guardar em 12 ciclos.
 */
export function CiclosVerba({ ciclos, total }: { ciclos: CicloVerba[]; total: number }) {
  const [atual, ...seguintes] = ciclos;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 min-[980px]:grid-cols-[1.3fr_1fr]">
        <CicloAtualCard ciclo={atual} />
        <div className="rounded-2xl bg-accent-soft-bg px-7 py-7">
          <p className="text-[13px] text-accent-soft-text">
            Para guardar em {ciclos.length} ciclos — até {formatarDataIso(ciclos.at(-1)!.fim)}
          </p>
          <p
            className={cn(
              "font-serif text-[40px] font-semibold leading-tight",
              total < 0 ? "text-warn" : "text-accent-soft-text"
            )}
          >
            {formatterMoeda.format(total)}
          </p>
          <p className="mt-1 text-sm text-accent-soft-text">
            Receita − contas recorrentes e dívidas − verba, somado ciclo a ciclo. Aportes e
            despesas avulsas não entram.
          </p>
        </div>
      </div>

      <ul className="divide-y divide-divider rounded-[14px] border border-border bg-card-bg px-5">
        {seguintes.map((ciclo) => {
          const deficit = ciclo.sobra_para_guardar < 0;
          return (
            <li
              key={ciclo.inicio}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3"
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium text-ink">{periodo(ciclo)}</span>
                <span className="block text-xs text-ink-muted-text">
                  Receita {formatterMoeda.format(ciclo.receita)} · contas{" "}
                  {formatterMoeda.format(ciclo.contas)} · {formatterMoeda.format(ciclo.por_dia)}
                  /dia
                </span>
              </span>
              <span
                className={cn(
                  "shrink-0 text-sm font-semibold",
                  deficit ? "text-warn-soft-text" : "text-accent-soft-text"
                )}
              >
                {deficit ? "Déficit " : "Guardar "}
                {formatterMoeda.format(ciclo.sobra_para_guardar)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

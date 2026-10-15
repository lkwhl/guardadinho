import type { ResumoCasa } from "@/lib/queries/casa";
import { formatarMesLabel } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** Totais da Casa: mês selecionado e próximos 12 meses (spec 036, RF06). */
export function CasaTotais({ resumo }: { resumo: ResumoCasa }) {
  const { totais } = resumo;

  return (
    <div className="grid gap-4 min-[980px]:grid-cols-[1.4fr_1fr]">
      <div className="relative overflow-hidden rounded-2xl bg-primary px-7 py-7">
        <div className="pointer-events-none absolute -right-16 -top-24 size-[220px] rounded-full bg-accent/[0.18]" />
        <p className="relative text-[13px] text-nav-inactive">
          Casa em {formatarMesLabel(resumo.mes)}
        </p>
        <p className="relative font-serif text-[40px] font-semibold text-primary-foreground">
          {formatterMoeda.format(totais.mes.total)}
        </p>
        <div className="relative mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-nav-inactive">
          <span>Pago {formatterMoeda.format(totais.mes.pago)}</span>
          <span>A pagar {formatterMoeda.format(totais.mes.a_pagar)}</span>
        </div>
      </div>

      <div className="rounded-[14px] border border-border bg-card-bg p-6">
        <p className="text-[13px] text-ink-muted-text">Casa nos próximos 12 meses</p>
        <p className="mt-1 font-serif text-[28px] font-semibold text-ink">
          {formatterMoeda.format(totais.proximos_12)}
        </p>
        <p className="mt-1 text-xs text-ink-muted-text">
          {formatarMesLabel(totais.primeiro_mes)} a {formatarMesLabel(totais.ultimo_mes)}
        </p>
      </div>
    </div>
  );
}

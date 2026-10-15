import type { MesDashboard, ResumoDashboard } from "@/lib/queries/dashboard";
import { formatarMesLabel } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function Card({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[14px] border border-border bg-card-bg p-6">
      <p className="text-[13px] text-ink-muted-text">{titulo}</p>
      {children}
    </div>
  );
}

/** Mês atual: pago, a pagar e sobra prevista (RF02, spec 033). */
export function MesAtualCard({ mes }: { mes: MesDashboard }) {
  const sobraPositiva = mes.sobra_prevista >= 0;

  return (
    <div className="relative overflow-hidden rounded-2xl bg-primary px-7 py-7">
      <div className="pointer-events-none absolute -right-16 -top-24 size-[220px] rounded-full bg-accent/[0.18]" />
      <p className="relative text-[13px] text-nav-inactive">
        {formatarMesLabel(mes.mes_referencia)} — já pago
      </p>
      <p className="relative font-serif text-[40px] font-semibold text-primary-foreground">
        {formatterMoeda.format(mes.despesa_realizada)}
      </p>
      <div className="relative mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-nav-inactive">
        <span>A pagar {formatterMoeda.format(mes.despesa_a_pagar)}</span>
        <span>
          Sobra prevista{" "}
          <span className={sobraPositiva ? "text-primary-foreground" : "text-warn"}>
            {formatterMoeda.format(mes.sobra_prevista)}
          </span>
        </span>
      </div>
    </div>
  );
}

/** Total a pagar no mês seguinte (RF03, RF05). */
export function ProximoMesCard({ mes }: { mes: MesDashboard }) {
  return (
    <Card titulo={`A pagar em ${formatarMesLabel(mes.mes_referencia)}`}>
      {mes.sem_dados ? (
        <p className="mt-2 text-sm text-ink-muted-text">
          Sem projeção — gere a projeção na tela de Transações.
        </p>
      ) : (
        <p className="mt-1 font-serif text-[28px] font-semibold text-ink">
          {formatterMoeda.format(mes.despesa_prevista)}
        </p>
      )}
    </Card>
  );
}

/** Total a pagar nos 12 meses seguintes ao atual (RF04, RF05). */
export function Proximos12MesesCard({
  proximos12,
  primeiroMes,
  ultimoMes,
}: {
  proximos12: ResumoDashboard["proximos_12"];
  primeiroMes: string;
  ultimoMes: string;
}) {
  return (
    <Card titulo="A pagar nos próximos 12 meses">
      <p className="mt-1 font-serif text-[28px] font-semibold text-ink">
        {formatterMoeda.format(proximos12.despesa_prevista)}
      </p>
      <p className="mt-1 text-xs text-ink-muted-text">
        {formatarMesLabel(primeiroMes)} a {formatarMesLabel(ultimoMes)}
        {proximos12.meses_sem_projecao > 0 &&
          ` · ${proximos12.meses_sem_projecao} ${
            proximos12.meses_sem_projecao === 1 ? "mês" : "meses"
          } sem projeção`}
      </p>
    </Card>
  );
}

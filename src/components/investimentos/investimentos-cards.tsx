import type { ResumoInvestimentos } from "@/lib/queries/investimentos";
import { cn, formatarMesLabel } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const formatterPercentual = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 1,
});

/** Acima de 100% exibe "100%+" (spec 037, RF12). */
function formatarPercentual(percentual: number) {
  return percentual > 1 ? "100%+" : formatterPercentual.format(percentual);
}

function Card({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[14px] border border-border bg-card-bg p-6">
      <p className="text-[13px] text-ink-muted-text">{titulo}</p>
      {children}
    </div>
  );
}

function Progresso({ percentual }: { percentual: number }) {
  return (
    <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
      <div
        className="h-full rounded-full bg-accent"
        style={{ width: `${Math.min(100, Math.max(0, percentual * 100))}%` }}
      />
    </div>
  );
}

/** Guardado e composição (spec 037, RF04). */
export function GuardadoCard({ guardado }: { guardado: ResumoInvestimentos["guardado"] }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-primary px-7 py-7">
      <div className="pointer-events-none absolute -right-16 -top-24 size-[220px] rounded-full bg-accent/[0.18]" />
      <p className="relative text-[13px] text-nav-inactive">Guardado</p>
      <p className="relative font-serif text-[40px] font-semibold text-primary-foreground">
        {formatterMoeda.format(guardado.total)}
      </p>
      <div className="relative mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-nav-inactive">
        <span>Saldo inicial {formatterMoeda.format(guardado.saldo_inicial)}</span>
        <span>Aportes {formatterMoeda.format(guardado.aportes)}</span>
        <span>Resgates {formatterMoeda.format(guardado.resgates)}</span>
      </div>
    </div>
  );
}

/** Reserva mínima de 6 meses dos essenciais (spec 037, RF12–RF14). */
export function ReservaCard({ reserva }: { reserva: ResumoInvestimentos["reserva"] }) {
  if (!reserva) {
    return (
      <Card titulo="Reserva mínima (6 meses)">
        <p className="mt-2 text-sm text-ink-muted-text">
          Não definida. Marque contas recorrentes e dívidas como{" "}
          <strong className="text-ink">Essencial</strong> para calcular a reserva.
        </p>
      </Card>
    );
  }

  return (
    <Card titulo="Reserva mínima (6 meses)">
      <p className="mt-1 font-serif text-[28px] font-semibold text-ink">
        {formatterMoeda.format(reserva.valor)}
      </p>
      {reserva.percentual !== null && <Progresso percentual={reserva.percentual} />}
      <p className="mt-2 text-xs text-ink-muted-text">
        {reserva.percentual !== null && `${formatarPercentual(reserva.percentual)} atingido · `}
        {reserva.falta > 0 ? `faltam ${formatterMoeda.format(reserva.falta)}` : "reserva atingida"}
      </p>
      <p className="mt-1 text-xs text-ink-muted-text">
        {formatarMesLabel(reserva.primeiro_mes)} a {formatarMesLabel(reserva.ultimo_mes)}
      </p>
      {reserva.meses_sem_projecao > 0 && (
        <p className="mt-1 text-xs text-warn-soft-text">
          {reserva.meses_sem_projecao}{" "}
          {reserva.meses_sem_projecao === 1 ? "mês sem projeção" : "meses sem projeção"} — a
          reserva pode estar subestimada. Gere a projeção em Transações.
        </p>
      )}
    </Card>
  );
}

/** Meta livre em R$ (spec 037, RF15). */
export function MetaCard({
  meta,
  onConfigurar,
}: {
  meta: ResumoInvestimentos["meta"];
  onConfigurar: () => void;
}) {
  if (!meta) {
    return (
      <Card titulo="Meta">
        <p className="mt-2 text-sm text-ink-muted-text">
          Nenhuma meta definida.{" "}
          <button
            type="button"
            onClick={onConfigurar}
            className="font-medium text-accent-soft-text hover:underline"
          >
            Definir meta
          </button>
        </p>
      </Card>
    );
  }

  return (
    <Card titulo="Meta">
      <p className="mt-1 font-serif text-[28px] font-semibold text-ink">
        {formatterMoeda.format(meta.valor)}
      </p>
      <Progresso percentual={meta.percentual} />
      <p className={cn("mt-2 text-xs text-ink-muted-text")}>
        {formatarPercentual(meta.percentual)} atingido ·{" "}
        {meta.falta > 0 ? `faltam ${formatterMoeda.format(meta.falta)}` : "meta atingida"}
      </p>
    </Card>
  );
}

/** Contas e dívidas que compõem a reserva (spec 037, RF12). */
export function ItensReservaList({
  itens,
}: {
  itens: NonNullable<ResumoInvestimentos["reserva"]>["itens"];
}) {
  return (
    <ul className="divide-y divide-divider">
      {itens.map((item) => (
        <li key={`${item.origem}-${item.id}`} className="flex items-center justify-between gap-3 py-2.5">
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-ink">{item.nome}</span>
            <span className="block text-xs text-ink-muted-text">
              {item.origem === "regra" ? "Conta recorrente" : "Dívida"}
            </span>
          </span>
          <span className="shrink-0 text-sm font-semibold text-ink">
            {formatterMoeda.format(item.valor)}
          </span>
        </li>
      ))}
    </ul>
  );
}

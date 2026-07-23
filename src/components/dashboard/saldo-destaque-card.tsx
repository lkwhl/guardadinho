import type { SaldoMensal } from "@/lib/queries/projecao";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const MESES_ABREVIADOS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

function formatarMesLabel(mesReferencia: string) {
  const [ano, mes] = mesReferencia.split("-");
  return `${MESES_ABREVIADOS[Number(mes) - 1]} de ${ano}`;
}

interface SaldoDestaqueCardProps {
  saldoMesInicial: SaldoMensal | null;
}

/** "Quanto vai sobrar" em destaque (RF01, spec 006; RF07, spec 011 — hero row). */
export function SaldoDestaqueCard({ saldoMesInicial }: SaldoDestaqueCardProps) {
  if (!saldoMesInicial) {
    return (
      <div className="rounded-2xl border border-border bg-card-bg p-6">
        <p className="text-sm text-ink-muted-text">
          Sem dado suficiente para projetar o saldo deste mês ainda.
        </p>
      </div>
    );
  }

  const positivo = saldoMesInicial.saldo >= 0;

  return (
    <div className="relative overflow-hidden rounded-2xl bg-primary px-7 py-7">
      <div className="pointer-events-none absolute -right-16 -top-24 size-[220px] rounded-full bg-accent/[0.18]" />
      <p className="relative text-[13px] text-nav-inactive">
        Saldo projetado — {formatarMesLabel(saldoMesInicial.mes_referencia)}
      </p>
      <p
        className={
          positivo
            ? "relative font-serif text-[44px] font-semibold text-primary-foreground"
            : "relative font-serif text-[44px] font-semibold text-warn"
        }
      >
        {formatterMoeda.format(saldoMesInicial.saldo)}
      </p>
      <p className="relative mt-2.5 text-sm text-nav-inactive">
        Receita {formatterMoeda.format(saldoMesInicial.receita)} − despesa{" "}
        {formatterMoeda.format(saldoMesInicial.despesa)}
      </p>
    </div>
  );
}

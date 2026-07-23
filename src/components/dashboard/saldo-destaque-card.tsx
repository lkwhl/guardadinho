import type { SaldoMensal } from "@/lib/queries/projecao";
import { formatarMesLabel } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

interface SaldoDestaqueCardProps {
  saldoMesInicial: SaldoMensal | null;
  mensagemVazia?: string;
}

/** "Quanto vai sobrar" em destaque (RF01, spec 006; RF07, spec 011 — hero row). */
export function SaldoDestaqueCard({
  saldoMesInicial,
  mensagemVazia = "Sem projeção para este mês ainda — clique em \"Gerar projeção\" na tela de Transações.",
}: SaldoDestaqueCardProps) {
  if (!saldoMesInicial) {
    return (
      <div className="rounded-2xl border border-border bg-card-bg p-6">
        <p className="text-sm text-ink-muted-text">{mensagemVazia}</p>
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

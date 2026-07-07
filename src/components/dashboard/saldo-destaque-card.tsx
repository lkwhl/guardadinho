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

/** "Quanto vai sobrar" em destaque (RF01, spec 006) — o que o usuário mais quer ver. */
export function SaldoDestaqueCard({ saldoMesInicial }: SaldoDestaqueCardProps) {
  if (!saldoMesInicial) {
    return (
      <div className="rounded-md border border-border p-6">
        <p className="text-sm text-muted-foreground">
          Sem dado suficiente para projetar o saldo deste mês ainda.
        </p>
      </div>
    );
  }

  const positivo = saldoMesInicial.saldo >= 0;

  return (
    <div className="rounded-md border border-border p-6">
      <p className="text-sm text-muted-foreground">
        Saldo projetado — {formatarMesLabel(saldoMesInicial.mes_referencia)}
      </p>
      <p
        className={
          positivo
            ? "text-4xl font-semibold text-foreground"
            : "text-4xl font-semibold text-destructive"
        }
      >
        {formatterMoeda.format(saldoMesInicial.saldo)}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Receita {formatterMoeda.format(saldoMesInicial.receita)} − despesa{" "}
        {formatterMoeda.format(saldoMesInicial.despesa)}
      </p>
    </div>
  );
}

import { cn } from "@/lib/utils";

function porcentagem(parte: number, total: number) {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, (parte / total) * 100));
}

/** Barra de progresso de parcelas (6px, `--accent`). */
export function BarraProgresso({
  valor,
  total,
  tom = "accent",
  rotulo,
  className,
}: {
  valor: number;
  total: number;
  tom?: "accent" | "caution";
  rotulo: string;
  className?: string;
}) {
  return (
    <div
      role="progressbar"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={valor}
      className={cn("h-1.5 flex-1 overflow-hidden rounded-[3px] bg-divider", className)}
    >
      <div
        className={cn(
          "h-full rounded-[3px] transition-[width] duration-[320ms] ease-standard",
          tom === "accent" ? "bg-accent" : "bg-caution-fill"
        )}
        style={{ width: `${porcentagem(valor, total)}%` }}
      />
    </div>
  );
}

/**
 * Barra do mês pago · a pagar · sobra (10px). `sobreMarca` usa as cores do
 * destaque verde (`--hero-*`).
 */
export function BarraMes({
  pago,
  aPagar,
  total,
  sobreMarca = false,
  className,
}: {
  pago: number;
  aPagar: number;
  /** Base da barra — normalmente a receita do mês. */
  total: number;
  sobreMarca?: boolean;
  className?: string;
}) {
  const base = Math.max(total, pago + aPagar);
  return (
    <div aria-hidden className={cn("flex h-2.5 gap-0.5 overflow-hidden rounded-[5px]", className)}>
      <div
        className={cn(
          "transition-[width] duration-[320ms] ease-standard",
          sobreMarca ? "bg-hero-pago" : "bg-accent"
        )}
        style={{ width: `${porcentagem(pago, base)}%` }}
      />
      <div
        className={cn(
          "transition-[width] duration-[320ms] ease-standard",
          sobreMarca ? "bg-hero-apagar" : "bg-caution-fill"
        )}
        style={{ width: `${porcentagem(aPagar, base)}%` }}
      />
      <div
        className={cn(
          "flex-1",
          sobreMarca
            ? "bg-hero-sobra"
            : "bg-surface-brand-soft shadow-[inset_0_0_0_1px_var(--border-strong)]"
        )}
      />
    </div>
  );
}

/** Quadradinho de legenda (8px). */
export function MarcaLegenda({ className }: { className: string }) {
  return <span aria-hidden className={cn("size-2 shrink-0 rounded-[2px]", className)} />;
}

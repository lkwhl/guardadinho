import { Check, ClockAlert } from "lucide-react";

import { cn } from "@/lib/utils";

export type TomBadge =
  | "pago"
  | "a_pagar"
  | "atrasada"
  | "projetado"
  | "essencial"
  | "neutro"
  | "sem_projecao"
  | "marca";

const CLASSES: Record<TomBadge, string> = {
  pago: "bg-positive-bg text-positive",
  a_pagar: "bg-caution-bg text-caution",
  atrasada: "bg-negative-bg text-negative",
  projetado: "bg-info-bg text-info",
  essencial: "bg-surface-brand-soft text-action-tonal-text",
  neutro: "bg-divider text-text-2",
  sem_projecao: "border border-dashed border-border-strong text-text-3",
  marca: "bg-white/15 text-on-brand",
};

/** Badge de status do DS — cor nunca é o único sinal (RNF07). */
export function Badge({
  tom,
  children,
  className,
}: {
  tom: TomBadge;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-[9px] text-caption font-semibold whitespace-nowrap",
        CLASSES[tom],
        className
      )}
    >
      {tom === "pago" && <Check className="size-[13px]" strokeWidth={2.5} />}
      {tom === "atrasada" && <ClockAlert className="size-[13px]" />}
      {children}
    </span>
  );
}

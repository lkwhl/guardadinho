"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export type EstadoCheck = "a_pagar" | "hoje" | "atrasada" | "receber" | "pago";

const ROTULO: Record<EstadoCheck, string> = {
  a_pagar: "Confirmar pagamento",
  hoje: "Confirmar pagamento (vence hoje)",
  atrasada: "Confirmar pagamento (atrasada)",
  receber: "Confirmar recebimento",
  pago: "Ver detalhe (pago)",
};

/** Check de pagamento do DS: anel de 26px em alvo de 48px, 5 estados (RF19). */
export function CheckPagamento({
  estado,
  onClick,
  desabilitado,
  nome,
}: {
  estado: EstadoCheck;
  onClick?: () => void;
  desabilitado?: boolean;
  nome?: string;
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onClick?.();
      }}
      disabled={desabilitado}
      aria-label={nome ? `${ROTULO[estado]}: ${nome}` : ROTULO[estado]}
      className="flex size-12 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-default"
    >
      <span
        className={cn(
          "flex size-[26px] items-center justify-center rounded-full transition-colors duration-[120ms]",
          estado === "a_pagar" && "border-2 border-border-strong",
          estado === "hoje" && "border-2 border-caution-fill",
          estado === "atrasada" && "border-2 border-negative-fill bg-negative-bg",
          estado === "receber" && "border-2 border-dashed border-accent",
          estado === "pago" && "bg-positive-fill text-white"
        )}
      >
        {estado === "pago" && <Check className="size-4" strokeWidth={3} />}
      </span>
    </button>
  );
}

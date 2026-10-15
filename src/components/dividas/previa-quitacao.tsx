"use client";

import { Calculator } from "lucide-react";

import { Segmentado } from "@/components/ui/segmentado";
import { formatarMoeda } from "@/lib/formatacao";
import type { EstrategiaQuitacaoAntecipada } from "@/lib/schemas/quitacao-antecipada.schema";
import { calcularPlanoQuitacaoAntecipada } from "@/lib/utils";

const ESTRATEGIAS = [
  { valor: "manter_valor_parcela", rotulo: "Menos parcelas" },
  { valor: "manter_quantidade_parcelas", rotulo: "Parcela menor" },
] satisfies { valor: EstrategiaQuitacaoAntecipada; rotulo: string }[];

/**
 * Estratégia + prévia do novo plano da quitação antecipada (spec 038,
 * RF22/RF44), compartilhada pelo sheet de confirmar parcela e pelo de
 * quitar. Mesma fórmula do servidor (`calcularPlanoQuitacaoAntecipada`).
 */
export function PreviaQuitacao({
  estrategia,
  onEstrategia,
  parcelasRestantes,
  valorParcela,
  valorAbatido,
  incluiTransacaoAtual,
  prefixo,
}: {
  estrategia: EstrategiaQuitacaoAntecipada;
  onEstrategia: (estrategia: EstrategiaQuitacaoAntecipada) => void;
  parcelasRestantes: number;
  valorParcela: number;
  valorAbatido: number;
  incluiTransacaoAtual: boolean;
  /** "Depois deste pagamento" ou "Novo plano". */
  prefixo: string;
}) {
  const texto = (() => {
    if (valorAbatido <= 0) return "Digite um valor para ver o novo plano";
    const plano = calcularPlanoQuitacaoAntecipada({
      parcelasRestantesAntes: parcelasRestantes,
      valorParcelaAtual: valorParcela,
      valorAbatido,
      incluiTransacaoAtual,
      estrategia,
    });
    if (plano.quitada) return "Esse valor quita a dívida inteira";
    return `${prefixo}: ${plano.quantidade_parcelas_restantes}x de ${formatarMoeda(plano.valor_parcela)}`;
  })();

  return (
    <div className="flex flex-col gap-3">
      <Segmentado
        rotulo="Estratégia de quitação"
        opcoes={ESTRATEGIAS}
        valor={estrategia}
        onChange={onEstrategia}
      />
      <p
        aria-live="polite"
        className="flex items-center gap-2 rounded-[10px] bg-surface-field px-3 py-2.5 text-body-m text-text-2"
      >
        <Calculator className="size-[18px] shrink-0 text-text-3" />
        {texto}
      </p>
    </div>
  );
}

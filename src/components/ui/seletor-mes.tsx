"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { BotaoIcone } from "@/components/ui/app-bar";
import { tituloMes } from "@/lib/formatacao";
import { gerarMesesReferencia } from "@/lib/utils";

function deslocar(mes: string, passo: number) {
  if (passo > 0) return gerarMesesReferencia(mes, 2)[1];
  const [ano, m] = mes.split("-").map(Number);
  const data = new Date(ano, m - 2, 1);
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;
}

/** Seletor de mês do DS: chevrons 48 + "Outubro 2026" e o período abaixo. */
export function SeletorMes({
  mes,
  onChange,
  legenda,
  minimo,
  maximo,
}: {
  mes: string;
  onChange: (mes: string) => void;
  /** "mês atual" · "fechado" · "previsto" · "sem projeção". */
  legenda?: string;
  minimo?: string;
  maximo?: string;
}) {
  const anterior = deslocar(mes, -1);
  const proximo = deslocar(mes, 1);

  return (
    <div className="flex h-12 items-center justify-between">
      <BotaoIcone
        rotulo="Mês anterior"
        onClick={() => onChange(anterior)}
        disabled={minimo !== undefined && anterior < minimo}
        className="text-text-2"
      >
        <ChevronLeft className="size-[22px]" />
      </BotaoIcone>
      <div className="text-center" aria-live="polite">
        <span className="block text-body-l leading-5 font-semibold text-text-1">{tituloMes(mes)}</span>
        {legenda && <span className="block text-caption leading-[14px] text-text-3">{legenda}</span>}
      </div>
      <BotaoIcone
        rotulo="Próximo mês"
        onClick={() => onChange(proximo)}
        disabled={maximo !== undefined && proximo > maximo}
        className="text-text-2"
      >
        <ChevronRight className="size-[22px]" />
      </BotaoIcone>
    </div>
  );
}

export { deslocar as deslocarMes };

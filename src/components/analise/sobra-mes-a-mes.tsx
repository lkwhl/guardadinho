"use client";

import { useState } from "react";
import { CalendarPlus, ChevronLeft, ChevronRight } from "lucide-react";

import { BotaoIcone } from "@/components/ui/app-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { tipoMes, valoresMes, type TipoMes } from "@/lib/analise";
import { formatarMoeda, mesCurto, tituloMes } from "@/lib/formatacao";
import type { MesDashboard } from "@/lib/queries/dashboard";
import { cn } from "@/lib/utils";

/** Meses visíveis por vez e passo dos chevrons (DS, Gráficos). */
const JANELA = 6;
const PASSO = 3;
/** Altura útil das barras, em px. */
const ALTURA = 140;
/** Altura fixa da barra "sem projeção": nunca aparece como zero (RF55). */
const ALTURA_SEM = 22;
const ALTURA_MINIMA = 6;

const LEGENDA_TIPO: Record<TipoMes, string> = {
  real: "sobrou",
  atual: "mês atual",
  prev: "previsto",
  sem: "sem projeção",
};

function legendaTipo(mes: MesDashboard) {
  // Passado sem confirmações é "sem registros" (ADR-118 do PRD).
  if (mes.periodo === "passado" && mes.sem_dados) return "sem registros";
  return LEGENDA_TIPO[tipoMes(mes)];
}

function janelaInicial(meses: MesDashboard[]) {
  const atual = meses.findIndex((m) => m.periodo === "atual");
  return Math.min(Math.max(0, atual - 2), Math.max(0, meses.length - JANELA));
}

/**
 * Escala comum aos 25 meses (a altura não muda ao navegar). Sobra negativa
 * desce abaixo da linha de base, em terracota, para continuar legível: a
 * área acima da base ocupa a fração proporcional ao maior positivo.
 */
function calcularEscala(meses: MesDashboard[]) {
  const sobras = meses.filter((m) => !m.sem_dados).map((m) => valoresMes(m).sobra);
  const maiorPositivo = Math.max(0, ...sobras);
  const maiorNegativo = Math.max(0, ...sobras.map((s) => -s));
  const total = maiorPositivo + maiorNegativo;
  const alturaPositiva =
    maiorNegativo === 0
      ? ALTURA
      : Math.max(ALTURA_SEM + 8, Math.round((ALTURA * maiorPositivo) / total));
  return {
    maiorPositivo: maiorPositivo || 1,
    maiorNegativo: maiorNegativo || 1,
    alturaPositiva,
    alturaNegativa: ALTURA - alturaPositiva,
  };
}

/**
 * "Sobra mês a mês" (spec 038, RF55, RF62): barras tocáveis com leitura fixa
 * acima (sem tooltip). Barras em divs, não Recharts, porque o DS pede o alvo
 * de toque na coluna inteira e a codificação hachurada/tracejada por mês.
 */
export function SobraMesAMes({
  meses,
  onGerarProjecao,
}: {
  meses: MesDashboard[];
  onGerarProjecao: (mes: string) => void;
}) {
  const [inicio, setInicio] = useState(() => janelaInicial(meses));
  const [selecionado, setSelecionado] = useState(
    () => meses.find((m) => m.periodo === "atual")?.mes_referencia ?? meses[0]?.mes_referencia
  );

  const maximoInicio = Math.max(0, meses.length - JANELA);
  const janela = meses.slice(inicio, inicio + JANELA);
  const escala = calcularEscala(meses);
  const temNegativo = janela.some((m) => !m.sem_dados && valoresMes(m).sobra < 0);

  function mover(direcao: -1 | 1) {
    const novoInicio = Math.min(maximoInicio, Math.max(0, inicio + direcao * PASSO));
    const novaJanela = meses.slice(novoInicio, novoInicio + JANELA);
    setInicio(novoInicio);
    if (!novaJanela.some((m) => m.mes_referencia === selecionado)) {
      const borda = direcao < 0 ? novaJanela.at(-1) : novaJanela[0];
      if (borda) setSelecionado(borda.mes_referencia);
    }
  }

  const mesSelecionado = meses.find((m) => m.mes_referencia === selecionado) ?? janela[0];
  if (!mesSelecionado) return null;
  const leitura = valoresMes(mesSelecionado);
  const semDadosSelecionado = mesSelecionado.sem_dados;
  const podeGerar = semDadosSelecionado && mesSelecionado.periodo === "futuro";
  const [ano] = mesSelecionado.mes_referencia.split("-");

  return (
    <Card className="flex flex-col gap-3 px-4 pb-4 pt-1">
      <div className="-mr-3 flex items-center justify-between">
        <h2 className="text-title-s font-semibold text-text-1">Sobra mês a mês</h2>
        <div className="flex">
          <BotaoIcone
            rotulo="Meses anteriores"
            onClick={() => mover(-1)}
            disabled={inicio <= 0}
            className="text-text-2"
          >
            <ChevronLeft className="size-[22px]" />
          </BotaoIcone>
          <BotaoIcone
            rotulo="Próximos meses"
            onClick={() => mover(1)}
            disabled={inicio >= maximoInicio}
            className="text-text-2"
          >
            <ChevronRight className="size-[22px]" />
          </BotaoIcone>
        </div>
      </div>

      <div
        aria-live="polite"
        className="flex min-h-14 flex-wrap items-end justify-between gap-x-3 gap-y-1 rounded-[12px] bg-surface-field px-3.5 py-2.5"
      >
        <div className="min-w-0">
          <p className="text-[13px] leading-[18px] text-text-3">
            {tituloMes(mesSelecionado.mes_referencia).split(" ")[0]} {ano} ·{" "}
            {legendaTipo(mesSelecionado)}
          </p>
          <p
            className={cn(
              "valor mt-0.5 font-serif text-[24px] leading-[30px] font-semibold",
              semDadosSelecionado
                ? "text-text-3"
                : leitura.sobra < 0
                  ? "text-negative"
                  : "text-text-1"
            )}
          >
            {semDadosSelecionado
              ? mesSelecionado.periodo === "passado"
                ? "Sem registros"
                : "Sem projeção"
              : formatarMoeda(leitura.sobra)}
          </p>
        </div>
        {!semDadosSelecionado && (
          <div className="valor shrink-0 text-right text-caption text-text-3">
            <p>Receita {formatarMoeda(leitura.receita)}</p>
            <p>Despesas {formatarMoeda(leitura.despesa)}</p>
          </div>
        )}
      </div>

      {podeGerar && (
        <Button variant="tonal" onClick={() => onGerarProjecao(mesSelecionado.mes_referencia)}>
          <CalendarPlus className="size-[18px]" />
          Gerar projeção
        </Button>
      )}

      <div className="relative flex gap-1.5" role="group" aria-label="Sobra por mês">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 h-px bg-border"
          style={{ top: escala.alturaPositiva }}
        />
        {janela.map((mes) => (
          <ColunaMes
            key={mes.mes_referencia}
            mes={mes}
            escala={escala}
            selecionado={mes.mes_referencia === mesSelecionado.mes_referencia}
            onSelecionar={() => setSelecionado(mes.mes_referencia)}
          />
        ))}
      </div>

      <ul className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-caption text-text-3">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-[3px] bg-accent" />
          Realizado
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-[3px] bg-surface-brand" />
          Mês atual
        </li>
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="size-2.5 rounded-[3px] border-[1.5px] border-accent bg-surface-brand-soft"
          />
          Previsto
        </li>
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="size-2.5 rounded-[3px] border-[1.5px] border-dashed border-border-strong"
          />
          Sem projeção
        </li>
        {temNegativo && (
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-[3px] bg-negative-fill" />
            Sobra negativa (abaixo da linha)
          </li>
        )}
      </ul>

      {/* RF62: os mesmos números da janela em texto, sem depender do toque. */}
      <details className="group -mx-1">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-1 rounded-[10px] px-1 text-body-m font-semibold text-link focus-visible:outline-2 focus-visible:outline-focus">
          <ChevronRight className="size-4 transition-transform group-open:rotate-90" />
          Ver estes meses em lista
        </summary>
        <dl className="mx-1 overflow-hidden rounded-[12px] border border-border">
          {janela.map((mes) => (
            <div
              key={mes.mes_referencia}
              className="flex min-h-11 items-center justify-between gap-3 border-b border-divider px-3 py-2 last:border-b-0"
            >
              <dt className="text-body-m text-text-2">
                {tituloMes(mes.mes_referencia)} · {legendaTipo(mes)}
              </dt>
              <dd
                className={cn(
                  "valor text-right text-body-m font-medium",
                  mes.sem_dados
                    ? "text-text-3"
                    : valoresMes(mes).sobra < 0
                      ? "text-negative"
                      : "text-text-1"
                )}
              >
                {mes.sem_dados ? "—" : formatarMoeda(valoresMes(mes).sobra)}
              </dd>
            </div>
          ))}
        </dl>
      </details>
    </Card>
  );
}

function ColunaMes({
  mes,
  escala,
  selecionado,
  onSelecionar,
}: {
  mes: MesDashboard;
  escala: ReturnType<typeof calcularEscala>;
  selecionado: boolean;
  onSelecionar: () => void;
}) {
  const tipo = tipoMes(mes);
  const sobra = valoresMes(mes).sobra;
  const negativo = tipo !== "sem" && sobra < 0;
  const altura =
    tipo === "sem"
      ? ALTURA_SEM
      : negativo
        ? Math.max(ALTURA_MINIMA, Math.round((-sobra / escala.maiorNegativo) * escala.alturaNegativa))
        : Math.max(
            ALTURA_MINIMA,
            Math.round((sobra / escala.maiorPositivo) * (escala.alturaPositiva - 4))
          );

  const barra = (
    <span
      className={cn(
        "block w-full max-w-[34px] outline-offset-2 transition-[height,outline-color] duration-[320ms] ease-[cubic-bezier(0.2,0,0,1)]",
        negativo ? "rounded-b-[8px] rounded-t-[2px]" : "rounded-t-[8px] rounded-b-[2px]",
        tipo === "real" && (negativo ? "bg-negative-fill" : "bg-accent"),
        tipo === "atual" && (negativo ? "bg-negative-fill" : "bg-surface-brand"),
        tipo === "prev" &&
          cn("hachura border-[1.5px]", negativo ? "border-negative-fill" : "border-accent"),
        tipo === "sem" && "border-[1.5px] border-dashed border-border-strong",
        selecionado
          ? "outline-2 outline-brand-gold"
          : mes.periodo === "atual"
            ? "outline-1 outline-brand-gold/60"
            : "outline-2 outline-transparent"
      )}
      style={{ height: altura }}
    />
  );

  const rotuloAcessivel = `${tituloMes(mes.mes_referencia)}, ${legendaTipo(mes)}${
    tipo === "sem" ? "" : `: ${formatarMoeda(sobra)}`
  }`;

  return (
    <button
      type="button"
      onClick={onSelecionar}
      aria-pressed={selecionado}
      aria-label={rotuloAcessivel}
      className="flex min-w-0 flex-1 flex-col items-center rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <span
        className="flex w-full items-end justify-center"
        style={{ height: escala.alturaPositiva }}
      >
        {!negativo && barra}
      </span>
      <span
        className="flex w-full items-start justify-center"
        style={{ height: escala.alturaNegativa }}
      >
        {negativo && barra}
      </span>
      <span
        className={cn(
          "mt-1.5 text-caption",
          selecionado ? "font-semibold text-text-1" : "text-text-3"
        )}
      >
        {mesCurto(mes.mes_referencia)}
      </span>
    </button>
  );
}

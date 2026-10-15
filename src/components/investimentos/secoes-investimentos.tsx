"use client";

import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, Destaque } from "@/components/ui/card";
import { BarraProgresso } from "@/components/ui/progresso";
import { diaMes, formatarMoeda, partesMoeda } from "@/lib/formatacao";
import type { CicloVerba, Movimentacao, ResumoInvestimentos } from "@/lib/queries/investimentos";
import { cn } from "@/lib/utils";

/** Acima de 100% exibe "100%+" (spec 037, RF12). */
export function formatarPercentual(percentual: number) {
  return percentual > 1 ? "100%+" : `${Math.floor(percentual * 100)}%`;
}

function periodoCiclo(ciclo: CicloVerba) {
  return `${diaMes(ciclo.inicio)} a ${diaMes(ciclo.fim)}`;
}

/** Destaque "Guardado" com a composição em pílulas (spec 038, RF51). */
export function DestaqueGuardado({ guardado }: { guardado: ResumoInvestimentos["guardado"] }) {
  const { inteiro, centavos } = partesMoeda(guardado.total);
  const pilulas = [
    `Inicial ${formatarMoeda(guardado.saldo_inicial)}`,
    `Aportes ${formatarMoeda(guardado.aportes)}`,
    `Resgates ${formatarMoeda(guardado.resgates)}`,
  ];

  return (
    <Destaque className="px-5 py-[18px]">
      <p className="text-[13px] leading-[18px] text-on-brand-2">Guardado</p>
      <p className="valor mt-0.5 font-serif text-[36px] leading-[42px] font-semibold">
        {inteiro}
        <span className="text-[24px]">{centavos}</span>
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {pilulas.map((texto) => (
          <span
            key={texto}
            className="valor inline-flex h-[26px] items-center rounded-full bg-white/[0.12] px-2.5 text-caption"
          >
            {texto}
          </span>
        ))}
      </div>
    </Destaque>
  );
}

/**
 * "Pode gastar por dia" do ciclo atual (RF51). Sem "já usados": o app não
 * rastreia o gasto real da verba (ADR-135 do PRD, ADR-009 da spec 038).
 */
export function CardPodeGastar({
  ciclo,
  onConfigurar,
}: {
  ciclo: CicloVerba | undefined;
  onConfigurar: () => void;
}) {
  if (!ciclo) {
    return (
      <Card className="flex flex-col gap-3 p-4">
        <p className="text-title-s font-semibold text-text-1">Pode gastar por dia</p>
        <p className="text-body-m text-text-2 text-pretty">
          Defina uma verba mensal de gastos (ex.: R$ 1.200 do dia 10 ao dia 10) para ver quanto
          pode gastar por dia e quanto sobra para guardar em cada ciclo.
        </p>
        <Button variant="tonal" className="self-start" onClick={onConfigurar}>
          Configurar verba
        </Button>
      </Card>
    );
  }

  const decorridos = ciclo.dias - ciclo.dias_restantes;

  return (
    <Card className="flex flex-col gap-2.5 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] leading-[18px] text-text-3">Pode gastar por dia</p>
          <p className="valor mt-0.5 font-serif text-[32px] leading-[38px] font-semibold text-text-1">
            {formatarMoeda(ciclo.por_dia)}
          </p>
        </div>
        <Badge tom="essencial">
          {ciclo.dias_restantes} {ciclo.dias_restantes === 1 ? "dia" : "dias"}
        </Badge>
      </div>
      <div className="flex">
        <BarraProgresso
          valor={decorridos}
          total={ciclo.dias}
          tom="caution"
          rotulo={`${decorridos} de ${ciclo.dias} dias do ciclo`}
          className="h-2 rounded-[4px]"
        />
      </div>
      <p className="text-[13px] leading-[18px] text-text-2">
        Verba de {formatarMoeda(ciclo.verba)} até {diaMes(ciclo.fim)}
      </p>
    </Card>
  );
}

function CardIndicador({
  titulo,
  percentual,
  rodape,
  onClick,
  acao,
}: {
  titulo: string;
  percentual: number | null;
  rodape: React.ReactNode;
  onClick?: () => void;
  acao?: React.ReactNode;
}) {
  const conteudo = (
    <>
      <p className="truncate text-[13px] leading-[18px] text-text-3">{titulo}</p>
      <p className="valor text-title-m leading-[26px] font-semibold text-text-1">
        {percentual === null ? "—" : formatarPercentual(percentual)}
      </p>
      {percentual !== null && (
        <div className="flex">
          <BarraProgresso
            valor={Math.min(percentual, 1)}
            total={1}
            rotulo={`${titulo}: ${formatarPercentual(percentual)}`}
          />
        </div>
      )}
      <div className="text-caption text-text-3">{rodape}</div>
      {acao}
    </>
  );
  const classes = "flex min-w-0 flex-col gap-2 rounded-[14px] border border-border bg-surface-card p-3.5 text-left";

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(classes, "hover:bg-divider focus-visible:outline-2 focus-visible:outline-focus")}
      >
        {conteudo}
      </button>
    );
  }
  return <div className={classes}>{conteudo}</div>;
}

/** Reserva mínima e meta lado a lado (RF51; spec 037, RF12–RF15). */
export function CardsReservaMeta({
  reserva,
  meta,
  onAbrirReserva,
  onConfigurar,
}: {
  reserva: ResumoInvestimentos["reserva"];
  meta: ResumoInvestimentos["meta"];
  onAbrirReserva: () => void;
  onConfigurar: () => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {reserva ? (
        <CardIndicador
          titulo="Reserva mínima"
          percentual={reserva.percentual}
          onClick={onAbrirReserva}
          rodape={
            reserva.percentual === null
              ? "sem projeção"
              : reserva.falta > 0
                ? `faltam ${formatarMoeda(reserva.falta)}`
                : "reserva atingida"
          }
        />
      ) : (
        <CardIndicador
          titulo="Reserva mínima"
          percentual={null}
          rodape="Marque contas e dívidas como Essencial para calcular."
        />
      )}
      {meta ? (
        <CardIndicador
          titulo={`Meta ${formatarMoeda(meta.valor)}`}
          percentual={meta.percentual}
          rodape={meta.falta > 0 ? `faltam ${formatarMoeda(meta.falta)}` : "meta atingida"}
        />
      ) : (
        <CardIndicador
          titulo="Meta"
          percentual={null}
          rodape="Nenhuma meta definida."
          acao={
            <Button variant="texto" size="sm" className="-ml-3.5 self-start" onClick={onConfigurar}>
              Definir meta
            </Button>
          }
        />
      )}
    </div>
  );
}

const VISIVEIS = 4;

/** "Para guardar" por ciclo: receita − contas − verba (spec 037, RF17–RF19). */
export function CardParaGuardar({ ciclos, total }: { ciclos: CicloVerba[]; total: number }) {
  const [todos, setTodos] = useState(false);
  const visiveis = todos ? ciclos : ciclos.slice(0, VISIVEIS);

  return (
    <Card className="overflow-hidden">
      <div className="flex items-baseline justify-between gap-3 px-4 pb-2 pt-3.5">
        <h2 className="text-title-s font-semibold text-text-1">Para guardar</h2>
        <span className={cn("valor text-[13px]", total < 0 ? "text-negative" : "text-text-3")}>
          {formatarMoeda(total)} em {ciclos.length} {ciclos.length === 1 ? "ciclo" : "ciclos"}
        </span>
      </div>
      {visiveis.map((ciclo) => {
        const deficit = ciclo.sobra_para_guardar < 0;
        return (
          <div
            key={ciclo.inicio}
            className="flex min-h-12 items-center justify-between gap-3 border-t border-divider px-4 text-body-m"
          >
            <span className="text-text-2">
              {periodoCiclo(ciclo)}
              {ciclo.atual && <span className="text-text-3"> · atual</span>}
            </span>
            <span className={cn("valor font-semibold", deficit ? "text-negative" : "text-positive")}>
              {deficit && "Déficit "}
              {formatarMoeda(ciclo.sobra_para_guardar)}
            </span>
          </div>
        );
      })}
      {ciclos.length > VISIVEIS && (
        <button
          type="button"
          onClick={() => setTodos((v) => !v)}
          className="flex min-h-12 w-full items-center justify-center gap-1 border-t border-divider text-body-m font-semibold text-link hover:bg-divider"
        >
          {todos ? "Ver menos" : `Ver todos (${ciclos.length})`}
        </button>
      )}
    </Card>
  );
}

const MOVIMENTACOES_VISIVEIS = 5;

/**
 * Aportes e resgates dos últimos 12 meses (spec 037, RF05). Só resgates
 * abrem detalhe (exclusão — RF10); aportes são transações.
 */
export function CardMovimentacoes({
  movimentacoes,
  onAbrirResgate,
}: {
  movimentacoes: Movimentacao[];
  onAbrirResgate: (movimentacao: Movimentacao) => void;
}) {
  const [todas, setTodas] = useState(false);
  const visiveis = todas ? movimentacoes : movimentacoes.slice(0, MOVIMENTACOES_VISIVEIS);

  return (
    <Card className="overflow-hidden">
      <h2 className="px-4 pb-1.5 pt-3.5 text-title-s font-semibold text-text-1">Movimentações</h2>
      {movimentacoes.length === 0 && (
        <p className="border-t border-divider px-4 py-4 text-body-m text-text-3">
          Nenhum aporte ou resgate nos últimos 12 meses.
        </p>
      )}
      {visiveis.map((movimentacao) => {
        const resgate = movimentacao.tipo === "resgate";
        const Icone = resgate ? ArrowDownLeft : ArrowUpRight;
        const conteudo = (
          <>
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-[10px]",
                resgate ? "bg-caution-bg text-caution" : "bg-positive-bg text-positive"
              )}
            >
              <Icone className="size-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] leading-5 font-medium text-text-1">
                {movimentacao.descricao ?? (resgate ? "Resgate" : "Aporte")}
              </span>
              <span className="block text-caption text-text-3">
                {diaMes(movimentacao.data)} · {resgate ? "Resgate" : "Aporte"}
              </span>
            </span>
            <span
              className={cn(
                "valor shrink-0 text-[15px] leading-5 font-semibold",
                resgate ? "text-caution" : "text-positive"
              )}
            >
              {resgate ? "− " : "+ "}
              {formatarMoeda(movimentacao.valor)}
            </span>
          </>
        );
        const classes =
          "flex min-h-[60px] w-full items-center gap-3 border-t border-divider px-4 py-1.5 text-left";

        return resgate ? (
          <button
            key={`resgate-${movimentacao.id}`}
            type="button"
            onClick={() => onAbrirResgate(movimentacao)}
            className={cn(classes, "hover:bg-divider focus-visible:outline-2 focus-visible:outline-focus")}
          >
            {conteudo}
          </button>
        ) : (
          <div key={`aporte-${movimentacao.id}`} className={classes}>
            {conteudo}
          </div>
        );
      })}
      {movimentacoes.length > MOVIMENTACOES_VISIVEIS && (
        <button
          type="button"
          onClick={() => setTodas((v) => !v)}
          className="flex min-h-12 w-full items-center justify-center border-t border-divider text-body-m font-semibold text-link hover:bg-divider"
        >
          {todas ? "Ver menos" : `Ver todas (${movimentacoes.length})`}
        </button>
      )}
    </Card>
  );
}

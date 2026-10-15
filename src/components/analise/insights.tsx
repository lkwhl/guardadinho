"use client";

import { ArrowDown, ArrowUp, CalendarPlus, Info, Landmark, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardCabecalho, Destaque, ValorDestaque } from "@/components/ui/card";
import { TileIcone } from "@/components/ui/lista";
import {
  alivioDividas,
  mesesApertados,
  sobraAcumulada,
  variacaoGastos,
} from "@/lib/analise";
import { capitalizar, formatarMoeda, mesAnoCurto, nomeMes } from "@/lib/formatacao";
import type { ResumoDashboard } from "@/lib/queries/dashboard";
import type { DividaComStatus } from "@/lib/queries/dividas";
import { cn } from "@/lib/utils";

const percentual = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 0,
  signDisplay: "exceptZero",
});

/** "Fevereiro de 2027" */
function mesPorExtenso(mes: string) {
  return `${capitalizar(nomeMes(mes))} de ${mes.slice(0, 4)}`;
}

function plural(n: number, singular: string, pluralTexto: string) {
  return `${n} ${n === 1 ? singular : pluralTexto}`;
}

/** Sobra acumulada nos próximos 12 meses (spec 038, RF59). */
export function SobraAcumulada({
  resumo,
  onGerarProjecao,
}: {
  resumo: ResumoDashboard;
  onGerarProjecao: (mes?: string) => void;
}) {
  const acumulado = sobraAcumulada(resumo);
  const falta = acumulado.total < 0;

  return (
    <Destaque>
      <p className="text-body-m text-on-brand-2">Próximos 12 meses</p>
      {acumulado.meses_com_projecao === 0 ? (
        <p className="mt-1 font-serif text-title-l font-semibold">Nenhum mês projetado ainda</p>
      ) : (
        <>
          <p className="mt-1 text-body-l text-on-brand">{falta ? "Vai faltar" : "Vai sobrar"}</p>
          <ValorDestaque valor={Math.abs(acumulado.total)} tamanho="xl" className="mt-0.5" />
          <p className="mt-1 text-body-m text-on-brand-2">
            nos próximos 12 meses, somando a sobra prevista de{" "}
            {plural(acumulado.meses_com_projecao, "mês", "meses")}
          </p>
        </>
      )}
      {acumulado.meses_sem_projecao > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4">
          <p className="text-body-m text-on-brand">
            {plural(acumulado.meses_sem_projecao, "mês ainda sem projeção", "meses ainda sem projeção")}
          </p>
          <Button
            variant="tonal"
            onClick={() => onGerarProjecao(acumulado.primeiro_sem_projecao ?? undefined)}
          >
            <CalendarPlus className="size-[18px]" />
            Gerar projeção
          </Button>
        </div>
      )}
    </Destaque>
  );
}

/** Mês mais apertado e alertas de sobra negativa (spec 038, RF58). */
export function MesMaisApertado({ resumo }: { resumo: ResumoDashboard }) {
  const { mais_apertado, negativos } = mesesApertados(resumo);
  if (!mais_apertado) return null;

  return (
    <Card>
      <CardCabecalho titulo="Mês mais apertado" subtitulo="Menor sobra prevista nos próximos 12 meses" />
      <p className="px-4 pb-4 pt-1 text-body-l text-text-1 text-pretty">
        <strong className="font-semibold">{mesPorExtenso(mais_apertado.mes_referencia)}</strong> é o
        mês mais apertado: {mais_apertado.sobra_prevista < 0 ? "faltam" : "sobra"}{" "}
        <span
          className={cn(
            "valor font-semibold",
            mais_apertado.sobra_prevista < 0 && "text-negative"
          )}
        >
          {formatarMoeda(Math.abs(mais_apertado.sobra_prevista))}
        </span>
        .
      </p>
      {negativos.length > 0 && (
        <ul className="border-t border-divider">
          {negativos.map((mes) => (
            <li
              key={mes.mes_referencia}
              className="flex min-h-[64px] items-center gap-3 border-b border-divider px-4 py-2.5 last:border-b-0"
            >
              <TileIcone icone={TriangleAlert} tom="negativo" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-body-l font-medium text-text-1">
                    {capitalizar(nomeMes(mes.mes_referencia))} {mes.mes_referencia.slice(0, 4)}
                  </p>
                  <Badge tom="atrasada">Sobra negativa</Badge>
                </div>
                <p className="text-[13px] leading-[18px] text-text-3">
                  Despesas previstas maiores que a receita
                </p>
              </div>
              <p className="valor shrink-0 text-body-l font-semibold text-negative">
                {formatarMoeda(mes.sobra_prevista)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Alívio de dívidas: quanto a sobra sobe quando cada dívida termina (RF60). */
export function AlivioDividas({ dividas }: { dividas: DividaComStatus[] }) {
  const alivios = alivioDividas(dividas);

  return (
    <Card>
      <CardCabecalho
        titulo="Alívio de dívidas"
        subtitulo="Quanto a sobra mensal sobe quando cada dívida termina"
      />
      {alivios.length === 0 ? (
        <p className="px-4 pb-4 pt-1 text-body-m text-text-2">Nenhuma dívida ativa para terminar.</p>
      ) : (
        <ul className="mt-1 border-t border-divider">
          {alivios.map((alivio) => (
            <li
              key={alivio.divida_id}
              className="flex min-h-[68px] items-center gap-3 border-b border-divider px-4 py-2.5 last:border-b-0"
            >
              <TileIcone icone={Landmark} />
              <div className="min-w-0 flex-1">
                <p className="text-body-l text-text-1 text-pretty">
                  Em {mesAnoCurto(alivio.mes_alivio)} sobram{" "}
                  <span className="valor font-semibold text-positive">
                    +{formatarMoeda(alivio.valor_parcela)}/mês
                  </span>{" "}
                  com o fim de {alivio.nome}
                </p>
                <p className="valor text-[13px] leading-[18px] text-text-3">
                  Última parcela em {mesAnoCurto(alivio.mes_fim)} · acumulado +
                  {formatarMoeda(alivio.acumulado)}/mês
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Variação de gastos: mês atual × média dos últimos 3 a 6 meses (RF61, RF06 do PRD). */
export function VariacaoGastos({ resumo }: { resumo: ResumoDashboard }) {
  const variacao = variacaoGastos(resumo);
  const cresce = variacao.diferenca > 0.005;
  const Seta = cresce ? ArrowUp : ArrowDown;

  return (
    <Card>
      <CardCabecalho
        titulo="Variação de gastos"
        subtitulo={
          variacao.meses_base > 0
            ? `Previsto em ${nomeMes(resumo.mes_atual)} contra a média de ${plural(variacao.meses_base, "mês realizado", "meses realizados")}`
            : `Previsto em ${nomeMes(resumo.mes_atual)}`
        }
      />
      <div className="flex flex-col gap-4 px-4 pb-4 pt-2">
        {variacao.pouco_historico && (
          <p className="flex items-start gap-2 rounded-[12px] bg-caution-bg px-3 py-2.5 text-body-m text-caution">
            <Info className="mt-0.5 size-4 shrink-0" />
            {variacao.meses_base === 0
              ? "Poucos meses de histórico: ainda não há mês realizado para comparar."
              : `Poucos meses de histórico: a média usa só ${plural(variacao.meses_base, "mês", "meses")}.`}
          </p>
        )}

        {variacao.meses_base > 0 && (
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-[12px]",
                cresce ? "bg-negative-bg text-negative" : "bg-positive-bg text-positive"
              )}
            >
              <Seta className="size-5" strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <p
                className={cn(
                  "valor font-serif text-title-m font-semibold",
                  cresce ? "text-negative" : "text-positive"
                )}
              >
                {variacao.percentual === null ? "—" : percentual.format(variacao.percentual)}
                <span className="ml-2 font-sans text-body-m font-medium">
                  {cresce ? "+" : "−"}
                  {formatarMoeda(Math.abs(variacao.diferenca))}
                </span>
              </p>
              <p className="text-[13px] leading-[18px] text-text-3">
                {cresce ? "acima" : "abaixo"} da média
              </p>
            </div>
          </div>
        )}

        <dl className="overflow-hidden rounded-[12px] border border-border">
          <div className="flex min-h-11 items-center justify-between gap-3 border-b border-divider px-3 py-2">
            <dt className="text-body-m text-text-2">Previsto em {nomeMes(resumo.mes_atual)}</dt>
            <dd className="valor text-body-m font-semibold text-text-1">
              {formatarMoeda(variacao.despesa_atual)}
            </dd>
          </div>
          <div className="flex min-h-11 items-center justify-between gap-3 px-3 py-2">
            <dt className="text-body-m text-text-2">Média mensal realizada</dt>
            <dd className="valor text-body-m font-medium text-text-1">
              {variacao.meses_base > 0 ? formatarMoeda(variacao.media) : "—"}
            </dd>
          </div>
        </dl>

        {variacao.categorias_que_mais_crescem.length > 0 && (
          <div className="flex flex-col gap-1">
            <h3 className="px-1 text-body-m font-semibold text-text-2">Categorias que mais crescem</h3>
            <ul className="overflow-hidden rounded-[12px] border border-border">
              {variacao.categorias_que_mais_crescem.map((c) => (
                <li
                  key={c.categoria_id}
                  className="flex min-h-14 items-center justify-between gap-3 border-b border-divider px-3 py-2 last:border-b-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-body-m font-medium text-text-1">{c.categoria_nome}</p>
                    <p className="valor text-caption text-text-3">
                      {formatarMoeda(c.valor_atual)} · média {formatarMoeda(c.media)}
                    </p>
                  </div>
                  <p className="valor flex shrink-0 items-center gap-1 text-body-m font-semibold text-negative">
                    <ArrowUp className="size-4" />
                    {c.percentual === null ? "nova" : percentual.format(c.percentual)}
                  </p>
                </li>
              ))}
            </ul>
            <p className="px-1 text-caption text-text-3">
              Por categoria, conta o que já foi pago neste mês contra a média mensal dos últimos 12.
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}

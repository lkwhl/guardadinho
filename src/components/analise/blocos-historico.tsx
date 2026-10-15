"use client";

import { useState } from "react";

import { BarrasCategorias } from "@/components/analise/barras-categorias";
import { Button } from "@/components/ui/button";
import { Card, CardCabecalho } from "@/components/ui/card";
import { CartaoLista, LinhaLista } from "@/components/ui/lista";
import { Segmentado } from "@/components/ui/segmentado";
import { historicoMeses } from "@/lib/analise";
import { formatarMoeda, tituloMes } from "@/lib/formatacao";
import type { ResumoDashboard } from "@/lib/queries/dashboard";
import { cn } from "@/lib/utils";

type Periodo = keyof ResumoDashboard["distribuicao"];

const PERIODOS: { valor: Periodo; rotulo: string; vazio: string }[] = [
  { valor: "mes_atual", rotulo: "Mês atual", vazio: "Nenhuma conta paga neste mês ainda." },
  {
    valor: "proximos_12",
    rotulo: "Próximos 12",
    vazio: "Sem despesas projetadas. Gere a projeção para ver a distribuição.",
  },
  { valor: "ultimos_12", rotulo: "Últimos 12", vazio: "Nenhuma conta paga nos últimos 12 meses." },
];

const percentual = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 });

/**
 * Despesas por categoria com período (spec 038, RF56). Os três recortes
 * chegam juntos no resumo: trocar o segmentado não faz nova requisição.
 * "Mês atual" e "Últimos 12" contam só o confirmado (ADR-118 do PRD).
 */
export function DespesasPorCategoria({
  distribuicao,
}: {
  distribuicao: ResumoDashboard["distribuicao"];
}) {
  const [periodo, setPeriodo] = useState<Periodo>("mes_atual");
  const atual = PERIODOS.find((p) => p.valor === periodo)!;
  const categorias = distribuicao[periodo];
  const total = categorias.reduce((soma, c) => soma + c.valor, 0);

  return (
    <Card>
      <CardCabecalho
        titulo="Despesas por categoria"
        subtitulo={total > 0 ? `Total ${formatarMoeda(total)}` : undefined}
      />
      <div className="flex flex-col gap-4 px-4 pb-4 pt-2">
        <Segmentado
          rotulo="Período"
          opcoes={PERIODOS.map(({ valor, rotulo }) => ({ valor, rotulo }))}
          valor={periodo}
          onChange={setPeriodo}
        />
        {total > 0 ? (
          <BarrasCategorias categorias={categorias} />
        ) : (
          <p className="py-4 text-center text-body-m text-text-2">{atual.vazio}</p>
        )}
      </div>
    </Card>
  );
}

const MAX_MAIORES = 8;

/**
 * Maiores despesas dos próximos 12 meses por categoria (RF57). O ranking por
 * conta individual (ADR-105) não é exposto por nenhum endpoint em uso e a
 * spec proíbe criar um (RNF10) — então o ranking usa
 * `distribuicao.proximos_12` do resumo, por categoria.
 */
export function MaioresDespesas({ categorias }: { categorias: ResumoDashboard["distribuicao"]["proximos_12"] }) {
  const maiores = [...categorias]
    .filter((c) => c.valor > 0)
    .sort((a, b) => b.valor - a.valor)
    .slice(0, MAX_MAIORES);

  return (
    <Card>
      <CardCabecalho titulo="Maiores despesas" subtitulo="Próximos 12 meses, por categoria" />
      {maiores.length === 0 ? (
        <p className="px-4 pb-4 pt-1 text-body-m text-text-2">
          Sem despesas projetadas para os próximos 12 meses.
        </p>
      ) : (
        <ol className="mt-1 border-t border-divider">
          {maiores.map((c, i) => (
            <li
              key={c.categoria_id}
              className="flex min-h-14 items-center gap-3 border-b border-divider px-4 py-2 last:border-b-0"
            >
              <span className="valor flex size-8 shrink-0 items-center justify-center rounded-full bg-divider text-body-m font-semibold text-text-2">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-body-l font-medium text-text-1">{c.categoria_nome}</p>
                <p className="valor text-[13px] leading-[18px] text-text-3">
                  {percentual.format(c.percentual)} das despesas previstas
                </p>
              </div>
              <p className="valor shrink-0 text-body-l font-semibold text-text-1">
                {formatarMoeda(c.valor)}
              </p>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

const HISTORICO_INICIAL = 6;

/** Histórico dos meses passados com dados, mais recente primeiro (RF57, ADR-118). */
export function HistoricoMeses({ resumo }: { resumo: ResumoDashboard }) {
  const [todos, setTodos] = useState(false);
  const meses = historicoMeses(resumo);
  const visiveis = todos ? meses : meses.slice(0, HISTORICO_INICIAL);

  return (
    <section className="flex flex-col gap-2">
      <div className="flex min-h-8 items-center justify-between gap-3 px-1">
        <h2 className="text-title-s font-semibold text-text-1">Histórico de meses</h2>
        {meses.length > HISTORICO_INICIAL && (
          <Button variant="texto" size="sm" onClick={() => setTodos((v) => !v)}>
            {todos ? "Ver menos" : `Ver todos (${meses.length})`}
          </Button>
        )}
      </div>
      {meses.length === 0 ? (
        <p className="rounded-[14px] border border-dashed border-border-strong px-4 py-6 text-center text-body-m text-text-2">
          Nenhum mês fechado com contas confirmadas ainda.
        </p>
      ) : (
        <CartaoLista>
          {visiveis.map((mes) => (
            <LinhaLista
              key={mes.mes_referencia}
              titulo={tituloMes(mes.mes_referencia)}
              meta={
                <span className="valor">
                  <span className="block">Receita {formatarMoeda(mes.receita_realizada)}</span>
                  <span className="block">Despesas {formatarMoeda(mes.despesa_realizada)}</span>
                </span>
              }
              fim={
                <div className="shrink-0 text-right">
                  <p
                    className={cn(
                      "valor text-body-l font-semibold",
                      mes.sobra_realizada < 0 ? "text-negative" : "text-text-1"
                    )}
                  >
                    {formatarMoeda(mes.sobra_realizada)}
                  </p>
                  <p className="mt-0.5 text-caption text-text-3">
                    {mes.sobra_realizada < 0 ? "faltou" : "sobrou"}
                  </p>
                </div>
              }
            />
          ))}
        </CartaoLista>
      )}
    </section>
  );
}

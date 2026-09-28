"use client";

import { useState } from "react";

import { AcumuladoAnoCard } from "@/components/dashboard/acumulado-ano-card";
import { ComposicaoDespesasChart } from "@/components/dashboard/composicao-despesas-chart";
import { ComprometidoLivreCard } from "@/components/dashboard/comprometido-livre-card";
import { ContasRankingChart } from "@/components/dashboard/contas-ranking-chart";
import { DespesasCategoriaPizza } from "@/components/dashboard/despesas-categoria-pizza";
import { DespesasPorCategoriaComposicao } from "@/components/dashboard/despesas-por-categoria-composicao";
import { DivergenciaProjecaoList } from "@/components/dashboard/divergencia-projecao-list";
import { DividasQuitacaoList } from "@/components/dashboard/dividas-quitacao-list";
import { DividasRecorrentesChart } from "@/components/dashboard/dividas-recorrentes-chart";
import { DividasRecorrentesPagoCard } from "@/components/dashboard/dividas-recorrentes-pago-card";
import { DividasRecorrentesProjetadoCard } from "@/components/dashboard/dividas-recorrentes-projetado-card";
import { ReceitaDespesaChart } from "@/components/dashboard/receita-despesa-chart";
import { ReceitaDespesaProximoMesCard } from "@/components/dashboard/receita-despesa-proximo-mes-card";
import { ReservaDestaqueCard } from "@/components/dashboard/reserva-destaque-card";
import { ReservaProjetadaChart } from "@/components/dashboard/reserva-projetada-chart";
import { SaldoDestaqueCard } from "@/components/dashboard/saldo-destaque-card";
import { SaldoProjetadoChart } from "@/components/dashboard/saldo-projetado-chart";
import { TotalDividasAnoCard } from "@/components/dashboard/total-dividas-ano-card";
import { VariacaoCategoriaList } from "@/components/dashboard/variacao-categoria-list";
import { useDividas } from "@/hooks/use-dividas";
import { useFluxoCaixa } from "@/hooks/use-fluxo-caixa";
import { useResumoMensal } from "@/hooks/use-projecao";
import type { SaldoMensal } from "@/lib/queries/projecao";
import { cn, formatarMesLabel, mesAtualSaoPaulo } from "@/lib/utils";

const TABS = [
  { key: "geral", label: "Visão geral" },
  { key: "projecao", label: "Projeção" },
  { key: "listas", label: "Categorias & dívidas" },
  { key: "contas", label: "Contas" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

const HORIZONTE_MESES = 12;

function saudacaoPeriodo() {
  const hora = new Date().getHours();
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}

/** Um mês sem nenhuma transação materializada ainda chega com receita e despesa
 * zeradas — tratado como "sem projeção" em vez de um saldo de fato zero (RF04,
 * spec 015). */
function mesSemProjecao(mes: SaldoMensal | undefined): boolean {
  return !mes || (mes.receita === 0 && mes.despesa === 0);
}

function SectionCard({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[14px] border border-border bg-card-bg p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

export default function DashboardPage() {
  const [tab, setTab] = useState<TabKey>("geral");
  const mesInicial = mesAtualSaoPaulo();
  const { data, isLoading, isError } = useResumoMensal(mesInicial, HORIZONTE_MESES);
  const { data: dividas } = useDividas();
  const { data: fluxoCaixa, isLoading: isLoadingFluxo, isError: isErrorFluxo } =
    useFluxoCaixa();

  // Sempre o mês atual + o seguinte, independente da janela fixa de 12 meses
  // do restante do Dashboard (RF05, spec 019; ADR-064 do PRD).
  const { data: dataProximoMes } = useResumoMensal(mesInicial, 2);
  const saldoProximoMes = dataProximoMes?.saldo_por_mes[1];
  const proximoMesVazio = mesSemProjecao(saldoProximoMes);

  return (
    <div className="flex flex-1 flex-col gap-7">
      <div>
        <p className="mb-1 text-[13px] text-ink-muted-text">{saudacaoPeriodo()}</p>
        <h1 className="font-serif text-[26px] font-semibold text-ink">
          Aqui está como você está indo
        </h1>
      </div>

      {(isLoadingFluxo || isLoading) && (
        <p className="text-sm text-ink-muted-text">Carregando...</p>
      )}

      {(isErrorFluxo || isError) && (
        <p className="text-sm text-destructive">
          Não foi possível carregar o dashboard. Tente novamente.
        </p>
      )}

      {fluxoCaixa && data && (
        <div className="grid gap-4 min-[980px]:grid-cols-[1.3fr_1fr]">
          <SaldoDestaqueCard saldoMesInicial={data.saldo_por_mes[0] ?? null} />
          <ReservaDestaqueCard reserva={fluxoCaixa.reserva} />
        </div>
      )}

      <div className="flex gap-6 border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              "-mb-px border-b-2 pb-2.5 text-sm transition-colors",
              tab === t.key
                ? "border-primary font-semibold text-ink"
                : "border-transparent font-medium text-ink-muted-text hover:text-ink"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {data && fluxoCaixa && tab === "geral" && (
        <div className="grid gap-5 min-[980px]:grid-cols-[1.4fr_1fr]">
          <SectionCard title="Comprometido vs. livre">
            <ComprometidoLivreCard dados={fluxoCaixa.comprometido_livre_por_mes} />
          </SectionCard>
          <div className="flex flex-col gap-5">
            <AcumuladoAnoCard acumulado={data.acumulado_ano} />
            <SaldoDestaqueCard
              saldoMesInicial={proximoMesVazio ? null : (saldoProximoMes ?? null)}
              mensagemVazia="Gere a projeção para ver o saldo do próximo mês."
            />
            <ReceitaDespesaProximoMesCard
              saldoProximoMes={proximoMesVazio ? null : (saldoProximoMes ?? null)}
            />
          </div>
        </div>
      )}

      {data && fluxoCaixa && tab === "geral" && (
        <div className="grid gap-5 min-[980px]:grid-cols-[1.4fr_1fr]">
          <SectionCard title="Dívidas vs. contas recorrentes por mês">
            <DividasRecorrentesChart dados={data.saldo_por_mes} />
          </SectionCard>
          <div className="flex flex-col gap-5">
            <DividasRecorrentesPagoCard mes={data.saldo_por_mes[0] ?? null} />
            <DividasRecorrentesProjetadoCard
              mes={proximoMesVazio ? null : (saldoProximoMes ?? null)}
            />
            <TotalDividasAnoCard total={data.total_dividas_horizonte} />
          </div>
        </div>
      )}

      {data && fluxoCaixa && tab === "projecao" && (
        <div className="flex flex-col gap-5">
          <SectionCard title="Saldo projetado por mês">
            <SaldoProjetadoChart dados={data.saldo_por_mes} />
          </SectionCard>
          <SectionCard title="Receita e despesa por mês">
            <ReceitaDespesaChart dados={data.saldo_por_mes} />
          </SectionCard>
          <SectionCard title="Reserva acumulada projetada">
            <ReservaProjetadaChart reserva={fluxoCaixa.reserva} />
          </SectionCard>
        </div>
      )}

      {data && tab === "listas" && (
        <div className="flex flex-col gap-5">
          <div className="grid gap-5 min-[980px]:grid-cols-2">
            <SectionCard title="Composição de despesas: fixas vs. variáveis">
              <ComposicaoDespesasChart dados={data.saldo_por_mes} />
            </SectionCard>
            <SectionCard title="Composição de despesas por categoria">
              <DespesasPorCategoriaComposicao dados={data.saldo_por_mes} />
            </SectionCard>
          </div>
          <div className="grid gap-5 min-[980px]:grid-cols-2">
            <SectionCard
              title={`Variação por categoria (${mesInicial} vs. média móvel de 3 meses)`}
            >
              <VariacaoCategoriaList variacoes={data.variacao_por_categoria} />
            </SectionCard>
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-ink">Dívidas — quitação projetada</h2>
              <DividasQuitacaoList dividas={dividas ?? []} />
            </div>
          </div>
          <SectionCard title="Estimativa vs. valor real confirmado">
            <DivergenciaProjecaoList divergencias={data.divergencias} />
          </SectionCard>
        </div>
      )}

      {data && tab === "contas" && (
        <div className="grid gap-5 min-[980px]:grid-cols-[1.4fr_1fr]">
          <SectionCard title={`Contas que mais custam — ${formatarMesLabel(mesInicial)}`}>
            <ContasRankingChart contas={data.saldo_por_mes[0]?.despesas_por_conta ?? []} />
          </SectionCard>
          <SectionCard title={`Despesa por categoria — ${formatarMesLabel(mesInicial)}`}>
            <DespesasCategoriaPizza
              categorias={data.saldo_por_mes[0]?.despesas_por_categoria ?? []}
            />
          </SectionCard>
        </div>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";

import { AcumuladoAnoCard } from "@/components/dashboard/acumulado-ano-card";
import { AnaliseIACard } from "@/components/dashboard/analise-ia-card";
import { ComposicaoDespesasChart } from "@/components/dashboard/composicao-despesas-chart";
import { ComprometidoLivreCard } from "@/components/dashboard/comprometido-livre-card";
import { DespesasPorCategoriaComposicao } from "@/components/dashboard/despesas-por-categoria-composicao";
import { DivergenciaProjecaoList } from "@/components/dashboard/divergencia-projecao-list";
import { DividasQuitacaoList } from "@/components/dashboard/dividas-quitacao-list";
import { FluxoCaixaDiarioChart } from "@/components/dashboard/fluxo-caixa-diario-chart";
import { PercentualMensalChart } from "@/components/dashboard/percentual-mensal-chart";
import { ReceitaDespesaChart } from "@/components/dashboard/receita-despesa-chart";
import { ReservaDestaqueCard } from "@/components/dashboard/reserva-destaque-card";
import { ReservaProjetadaChart } from "@/components/dashboard/reserva-projetada-chart";
import { SaldoDestaqueCard } from "@/components/dashboard/saldo-destaque-card";
import { SaldoProjetadoChart } from "@/components/dashboard/saldo-projetado-chart";
import { VariacaoCategoriaList } from "@/components/dashboard/variacao-categoria-list";
import { Button } from "@/components/ui/button";
import { useDividas } from "@/hooks/use-dividas";
import { useFluxoCaixa } from "@/hooks/use-fluxo-caixa";
import { useResumoMensal } from "@/hooks/use-projecao";
import { cn, mesAtualSaoPaulo } from "@/lib/utils";

const OPCOES_DIAS_FLUXO = [30, 60, 90] as const;

const TABS = [
  { key: "geral", label: "Visão geral" },
  { key: "projecao", label: "Projeção" },
  { key: "indicadores", label: "Indicadores" },
  { key: "listas", label: "Categorias & dívidas" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

function saudacaoPeriodo() {
  const hora = new Date().getHours();
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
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
  const [meses, setMeses] = useState(6);
  const [diasFluxo, setDiasFluxo] = useState<(typeof OPCOES_DIAS_FLUXO)[number]>(30);
  const [tab, setTab] = useState<TabKey>("geral");
  const mesInicial = mesAtualSaoPaulo();
  const { data, isLoading, isError } = useResumoMensal(mesInicial, meses);
  const { data: dividas } = useDividas();
  const { data: fluxoCaixa, isLoading: isLoadingFluxo, isError: isErrorFluxo } =
    useFluxoCaixa(diasFluxo);

  return (
    <div className="flex flex-1 flex-col gap-7">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <p className="mb-1 text-[13px] text-ink-muted-text">{saudacaoPeriodo()}</p>
          <h1 className="font-serif text-[26px] font-semibold text-ink">
            Aqui está como você está indo
          </h1>
        </div>
        <div className="flex items-center gap-2 rounded-[10px] border border-border bg-card-bg px-2.5 py-1.5">
          <span className="text-[13px] text-ink-muted-text">Horizonte</span>
          <button
            type="button"
            onClick={() => setMeses((m) => Math.max(1, m - 1))}
            aria-label="Diminuir horizonte"
            className="flex size-6 items-center justify-center rounded-[6px] border border-border bg-bg text-sm text-ink hover:bg-muted"
          >
            −
          </button>
          <span className="min-w-[52px] text-center text-sm font-semibold text-ink">
            {meses} meses
          </span>
          <button
            type="button"
            onClick={() => setMeses((m) => Math.min(12, m + 1))}
            aria-label="Aumentar horizonte"
            className="flex size-6 items-center justify-center rounded-[6px] border border-border bg-bg text-sm text-ink hover:bg-muted"
          >
            +
          </button>
        </div>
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

      <AnaliseIACard mesInicial={mesInicial} meses={meses} />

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
            <SectionCard
              title="Fluxo de caixa futuro"
              action={
                <div className="flex gap-1.5">
                  {OPCOES_DIAS_FLUXO.map((opcao) => (
                    <Button
                      key={opcao}
                      type="button"
                      size="sm"
                      variant={diasFluxo === opcao ? "default" : "outline"}
                      className="h-[30px] px-3 text-xs"
                      onClick={() => setDiasFluxo(opcao)}
                    >
                      {opcao}d
                    </Button>
                  ))}
                </div>
              }
            >
              <FluxoCaixaDiarioChart dados={fluxoCaixa.fluxo_diario} />
            </SectionCard>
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

      {data && tab === "indicadores" && (
        <div className="grid gap-4 min-[560px]:grid-cols-2 min-[980px]:grid-cols-4">
          <div className="rounded-[14px] border border-border bg-card-bg p-5">
            <PercentualMensalChart
              titulo="Carga tributária efetiva"
              dados={data.saldo_por_mes.map((d) => ({
                mes_referencia: d.mes_referencia,
                valor: d.carga_tributaria_percentual,
              }))}
            />
          </div>
          <div className="rounded-[14px] border border-border bg-card-bg p-5">
            <PercentualMensalChart
              titulo="Taxa de poupança"
              dados={data.saldo_por_mes.map((d) => ({
                mes_referencia: d.mes_referencia,
                valor: d.taxa_poupanca_percentual,
              }))}
            />
          </div>
          <div className="rounded-[14px] border border-border bg-card-bg p-5">
            <PercentualMensalChart
              titulo="Concentração de renda"
              dados={data.saldo_por_mes.map((d) => ({
                mes_referencia: d.mes_referencia,
                valor: d.concentracao_renda_percentual,
              }))}
            />
          </div>
          <div className="rounded-[14px] border border-border bg-card-bg p-5">
            <PercentualMensalChart
              titulo="Confirmado vs. projetado"
              dados={data.saldo_por_mes.map((d) => ({
                mes_referencia: d.mes_referencia,
                valor: d.percentual_confirmado,
              }))}
            />
          </div>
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
    </div>
  );
}

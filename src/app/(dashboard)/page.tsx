"use client";

import { DistribuicaoCategorias } from "@/components/dashboard/distribuicao-categorias";
import { HistoricoMesesTable } from "@/components/dashboard/historico-meses-table";
import { PainelDividas } from "@/components/dashboard/painel-dividas";
import {
  MesAtualCard,
  ProximoMesCard,
  Proximos12MesesCard,
} from "@/components/dashboard/resumo-meses-cards";
import { SobraEvolucaoChart } from "@/components/dashboard/sobra-evolucao-chart";
import { Button } from "@/components/ui/button";
import { useResumoDashboard } from "@/hooks/use-dashboard";
import { useDividas } from "@/hooks/use-dividas";

function saudacaoPeriodo() {
  const hora = new Date().getHours();
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[14px] border border-border bg-card-bg p-6">
      <h2 className="mb-4 text-sm font-semibold text-ink">{title}</h2>
      {children}
    </div>
  );
}

/**
 * Dashboard essencial (spec 033): página única, sem abas (RF01/RF16), com no
 * máximo 2 requisições de dados — resumo consolidado + dívidas (RNF02).
 */
export default function DashboardPage() {
  const resumo = useResumoDashboard();
  const dividas = useDividas();

  const isLoading = resumo.isLoading || dividas.isLoading;
  const isError = resumo.isError || dividas.isError;

  function tentarNovamente() {
    if (resumo.isError) resumo.refetch();
    if (dividas.isError) dividas.refetch();
  }

  const dados = resumo.data;
  const mesAtual = dados?.meses.find((mes) => mes.periodo === "atual");
  const futuros = dados?.meses.filter((mes) => mes.periodo === "futuro") ?? [];

  return (
    <div className="flex flex-1 flex-col gap-7">
      <div>
        <p className="mb-1 text-[13px] text-ink-muted-text">{saudacaoPeriodo()}</p>
        <h1 className="font-serif text-[26px] font-semibold text-ink">
          Aqui está como você está indo
        </h1>
      </div>

      {isLoading && <p className="text-sm text-ink-muted-text">Carregando...</p>}

      {isError && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-destructive">
            Não foi possível carregar o dashboard.
          </p>
          <Button type="button" variant="outline" onClick={tentarNovamente}>
            Tentar novamente
          </Button>
        </div>
      )}

      {!isError && dados && mesAtual && dividas.data && (
        <>
          <div className="grid gap-4 min-[980px]:grid-cols-[1.4fr_1fr_1fr]">
            <MesAtualCard mes={mesAtual} />
            <ProximoMesCard mes={futuros[0]} />
            <Proximos12MesesCard
              proximos12={dados.proximos_12}
              primeiroMes={futuros[0].mes_referencia}
              ultimoMes={futuros.at(-1)!.mes_referencia}
            />
          </div>

          <SectionCard title="Evolução da sobra">
            <SobraEvolucaoChart meses={dados.meses} mesAtual={dados.mes_atual} />
          </SectionCard>

          <div className="grid gap-5 min-[980px]:grid-cols-[1fr_1fr]">
            <SectionCard title="Últimos 12 meses">
              <HistoricoMesesTable meses={dados.meses} />
            </SectionCard>
            <SectionCard title="Despesas por categoria">
              <DistribuicaoCategorias distribuicao={dados.distribuicao} />
            </SectionCard>
          </div>

          <SectionCard title="Dívidas">
            <PainelDividas
              indicadores={dados.dividas}
              parcelasMesAtual={mesAtual.despesa_dividas}
              dividas={dividas.data}
            />
          </SectionCard>
        </>
      )}
    </div>
  );
}

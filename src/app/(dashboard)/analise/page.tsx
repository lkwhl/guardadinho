"use client";

import { useState } from "react";

import {
  DespesasPorCategoria,
  HistoricoMeses,
  MaioresDespesas,
} from "@/components/analise/blocos-historico";
import {
  AlivioDividas,
  MesMaisApertado,
  SobraAcumulada,
  VariacaoGastos,
} from "@/components/analise/insights";
import { SobraMesAMes } from "@/components/analise/sobra-mes-a-mes";
import { SheetGerarProjecao } from "@/components/transacoes/sheet-gerar-projecao";
import { AppBar } from "@/components/ui/app-bar";
import { BannerOffline, Esqueleto, EstadoErro } from "@/components/ui/estados";
import { useResumoDashboard } from "@/hooks/use-dashboard";
import { useDividas } from "@/hooks/use-dividas";

function EsqueletoAnalise() {
  return (
    <div role="status" aria-label="Carregando" className="flex flex-col gap-4">
      <Esqueleto className="h-40 rounded-[20px]" />
      <Esqueleto className="h-28" />
      <Esqueleto className="h-[340px]" />
      <Esqueleto className="h-48" />
      <Esqueleto className="h-56" />
    </div>
  );
}

/**
 * Análise (spec 038, ADR-005, RF55–RF62): blocos herdados do dashboard da
 * spec 033 e quatro insights, todos calculados em memória sobre o resumo e
 * as dívidas já lidos. Ordem pelo princípio "O futuro vem primeiro".
 */
export default function AnalisePage() {
  const resumo = useResumoDashboard();
  const dividas = useDividas();
  const [gerar, setGerar] = useState<{ aberto: boolean; mes?: string }>({ aberto: false });

  const abrirGerar = (mes?: string) => setGerar({ aberto: true, mes });
  const carregando = resumo.isLoading || dividas.isLoading;
  const erro = resumo.isError || dividas.isError;

  return (
    <>
      <AppBar titulo="Análise" />
      <div className="flex flex-col gap-4 pb-6 pt-2">
        <BannerOffline atualizadoEm={resumo.dataUpdatedAt || undefined} />

        {carregando ? (
          <EsqueletoAnalise />
        ) : erro || !resumo.data || !dividas.data ? (
          <EstadoErro
            conteudo="a análise"
            onTentarDeNovo={() => {
              if (resumo.isError) void resumo.refetch();
              if (dividas.isError) void dividas.refetch();
            }}
          />
        ) : (
          <>
            <SobraAcumulada resumo={resumo.data} onGerarProjecao={abrirGerar} />
            <MesMaisApertado resumo={resumo.data} />
            <SobraMesAMes meses={resumo.data.meses} onGerarProjecao={abrirGerar} />
            <AlivioDividas dividas={dividas.data} />
            <VariacaoGastos resumo={resumo.data} />
            <DespesasPorCategoria distribuicao={resumo.data.distribuicao} />
            <MaioresDespesas categorias={resumo.data.distribuicao.proximos_12} />
            <HistoricoMeses resumo={resumo.data} />
          </>
        )}
      </div>

      <SheetGerarProjecao
        open={gerar.aberto}
        onOpenChange={(aberto) => setGerar((atual) => ({ ...atual, aberto }))}
        mesInicial={gerar.mes}
      />
    </>
  );
}

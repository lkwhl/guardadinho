"use client";

import { useState } from "react";

import { AcumuladoAnoCard } from "@/components/dashboard/acumulado-ano-card";
import { AnaliseIACard } from "@/components/dashboard/analise-ia-card";
import { ComposicaoDespesasChart } from "@/components/dashboard/composicao-despesas-chart";
import { DespesasPorCategoriaComposicao } from "@/components/dashboard/despesas-por-categoria-composicao";
import { DivergenciaProjecaoList } from "@/components/dashboard/divergencia-projecao-list";
import { PercentualMensalChart } from "@/components/dashboard/percentual-mensal-chart";
import { ReceitaDespesaChart } from "@/components/dashboard/receita-despesa-chart";
import { SaldoDestaqueCard } from "@/components/dashboard/saldo-destaque-card";
import { SaldoProjetadoChart } from "@/components/dashboard/saldo-projetado-chart";
import { VariacaoCategoriaList } from "@/components/dashboard/variacao-categoria-list";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useResumoMensal } from "@/hooks/use-projecao";
import { mesAtualSaoPaulo } from "@/lib/utils";

export default function DashboardPage() {
  const [meses, setMeses] = useState(6);
  const mesInicial = mesAtualSaoPaulo();
  const { data, isLoading, isError } = useResumoMensal(mesInicial, meses);

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-foreground">Dashboard</h1>
        <div className="max-w-[160px] space-y-2">
          <Label htmlFor="meses">Horizonte (meses)</Label>
          <Input
            id="meses"
            type="number"
            min={1}
            max={12}
            value={meses}
            onChange={(event) => setMeses(Number(event.target.value) || 1)}
          />
        </div>
      </div>

      {isLoading && (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      )}

      {isError && (
        <p className="text-sm text-destructive">
          Não foi possível carregar o dashboard. Tente novamente.
        </p>
      )}

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <SaldoDestaqueCard saldoMesInicial={data.saldo_por_mes[0] ?? null} />
            <AcumuladoAnoCard acumulado={data.acumulado_ano} />
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-medium text-muted-foreground">
              Saldo projetado por mês
            </h2>
            <SaldoProjetadoChart dados={data.saldo_por_mes} />
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-medium text-muted-foreground">
              Receita e despesa por mês
            </h2>
            <ReceitaDespesaChart dados={data.saldo_por_mes} />
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-medium text-muted-foreground">
              Indicadores mensais
            </h2>
            <div className="grid gap-6 sm:grid-cols-2">
              <PercentualMensalChart
                titulo="Carga tributária efetiva"
                dados={data.saldo_por_mes.map((d) => ({
                  mes_referencia: d.mes_referencia,
                  valor: d.carga_tributaria_percentual,
                }))}
              />
              <PercentualMensalChart
                titulo="Taxa de poupança"
                dados={data.saldo_por_mes.map((d) => ({
                  mes_referencia: d.mes_referencia,
                  valor: d.taxa_poupanca_percentual,
                }))}
              />
              <PercentualMensalChart
                titulo="Concentração de renda"
                dados={data.saldo_por_mes.map((d) => ({
                  mes_referencia: d.mes_referencia,
                  valor: d.concentracao_renda_percentual,
                }))}
              />
              <PercentualMensalChart
                titulo="Confirmado vs. projetado"
                dados={data.saldo_por_mes.map((d) => ({
                  mes_referencia: d.mes_referencia,
                  valor: d.percentual_confirmado,
                }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-medium text-muted-foreground">
              Composição de despesas: fixas vs. variáveis
            </h2>
            <ComposicaoDespesasChart dados={data.saldo_por_mes} />
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-medium text-muted-foreground">
              Composição de despesas por categoria
            </h2>
            <DespesasPorCategoriaComposicao dados={data.saldo_por_mes} />
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-medium text-muted-foreground">
              Variação de gastos por categoria ({mesInicial} vs. média móvel de 3
              meses)
            </h2>
            <VariacaoCategoriaList variacoes={data.variacao_por_categoria} />
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-medium text-muted-foreground">
              Divergência entre estimativa e valor real confirmado
            </h2>
            <DivergenciaProjecaoList divergencias={data.divergencias} />
          </div>

          <AnaliseIACard mesInicial={mesInicial} meses={meses} />
        </>
      )}
    </div>
  );
}

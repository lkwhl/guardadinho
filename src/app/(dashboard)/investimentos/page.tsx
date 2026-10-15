"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, Plus, Settings } from "lucide-react";

import { CiclosVerba } from "@/components/investimentos/ciclos-verba";
import { ConfiguracaoDialog } from "@/components/investimentos/configuracao-dialog";
import {
  GuardadoCard,
  ItensReservaList,
  MetaCard,
  ReservaCard,
} from "@/components/investimentos/investimentos-cards";
import { MovimentacoesList } from "@/components/investimentos/movimentacoes-list";
import { ResgateDialog } from "@/components/investimentos/resgate-dialog";
import { AvulsaFormDialog } from "@/components/transacoes/avulsa-form-dialog";
import { Button } from "@/components/ui/button";
import { useResumoInvestimentos } from "@/hooks/use-investimentos";

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[14px] border border-border bg-card-bg p-6">
      <h2 className="mb-4 text-sm font-semibold text-ink">{title}</h2>
      {children}
    </div>
  );
}

/**
 * Investimentos (spec 037): guardado, reserva mínima, meta e verba mensal.
 * Substitui o Dia a Dia (spec 031, ADR-007).
 */
export default function InvestimentosPage() {
  const { data: resumo, isLoading, isError, refetch } = useResumoInvestimentos();

  const [configuracaoAberta, setConfiguracaoAberta] = useState(false);
  const [aporteAberto, setAporteAberto] = useState(false);
  const [resgateAberto, setResgateAberto] = useState(false);

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-[26px] font-semibold text-ink">Investimentos</h1>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setConfiguracaoAberta(true)}
            disabled={!resumo}
          >
            <Settings className="size-4" />
            Configurar
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setResgateAberto(true)}
            disabled={!resumo}
          >
            <ArrowDownToLine className="size-4" />
            Registrar resgate
          </Button>
          <Button
            type="button"
            onClick={() => setAporteAberto(true)}
            disabled={!resumo?.tem_categoria_investimento}
          >
            <Plus className="size-4" />
            Registrar aporte
          </Button>
        </div>
      </div>

      {isLoading && <p className="text-sm text-ink-muted-text">Carregando...</p>}

      {isError && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-destructive">Não foi possível carregar Investimentos.</p>
          <Button type="button" variant="outline" onClick={() => refetch()}>
            Tentar novamente
          </Button>
        </div>
      )}

      {resumo && (
        <>
          {!resumo.tem_categoria_investimento && (
            <p className="rounded-[14px] border border-border bg-card-bg p-4 text-sm text-ink-muted-text">
              Para registrar aportes, crie uma categoria de despesa com o subtipo{" "}
              <strong className="text-ink">Investimento</strong>.{" "}
              <Link
                href="/categorias"
                className="font-medium text-accent-soft-text hover:underline"
              >
                Ir para Categorias
              </Link>
            </p>
          )}

          <GuardadoCard guardado={resumo.guardado} />

          <div className="grid gap-4 min-[980px]:grid-cols-2">
            <ReservaCard reserva={resumo.reserva} />
            <MetaCard meta={resumo.meta} onConfigurar={() => setConfiguracaoAberta(true)} />
          </div>

          <div>
            <h2 className="mb-3 font-serif text-lg font-semibold text-ink">Verba mensal</h2>
            {resumo.ciclos.length > 0 ? (
              <CiclosVerba ciclos={resumo.ciclos} total={resumo.total_sobra_12_ciclos} />
            ) : (
              <div className="rounded-[14px] border border-border bg-card-bg p-6 text-sm text-ink-muted-text">
                Defina uma verba mensal de gastos (ex.: R$ 1.200 do dia 10 ao dia 10) para ver
                quanto pode gastar por dia e quanto sobra para guardar em cada ciclo.{" "}
                <button
                  type="button"
                  onClick={() => setConfiguracaoAberta(true)}
                  className="font-medium text-accent-soft-text hover:underline"
                >
                  Configurar verba
                </button>
              </div>
            )}
          </div>

          <div className="grid gap-5 min-[980px]:grid-cols-[1fr_1fr]">
            <SectionCard title="Aportes e resgates (últimos 12 meses)">
              <MovimentacoesList movimentacoes={resumo.movimentacoes} />
            </SectionCard>
            {resumo.reserva && (
              <SectionCard title="Essenciais na reserva">
                <ItensReservaList itens={resumo.reserva.itens} />
              </SectionCard>
            )}
          </div>

          <ConfiguracaoDialog
            open={configuracaoAberta}
            onOpenChange={setConfiguracaoAberta}
            configuracao={resumo.configuracao}
          />
        </>
      )}

      <ResgateDialog open={resgateAberto} onOpenChange={setResgateAberto} />
      <AvulsaFormDialog
        open={aporteAberto}
        onOpenChange={setAporteAberto}
        subtipoCategoria="investimento"
        criarComoPaga
        tituloNova="Registrar aporte"
        mensagemSucesso="Aporte registrado"
      />
    </div>
  );
}

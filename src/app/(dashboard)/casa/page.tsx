"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Receipt, Repeat } from "lucide-react";

import { CasaDividasList } from "@/components/casa/casa-dividas-list";
import { CasaRegrasList } from "@/components/casa/casa-regras-list";
import { CasaTotais } from "@/components/casa/casa-totais";
import { CasaTransacoesList } from "@/components/casa/casa-transacoes-list";
import { DespesasCategoriaPizza } from "@/components/dashboard/despesas-categoria-pizza";
import { RegraFormDialog } from "@/components/regras/regra-form-dialog";
import {
  AvulsaFormDialog,
  type AvulsaEmEdicao,
} from "@/components/transacoes/avulsa-form-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { MonthInput } from "@/components/ui/month-input";
import { useResumoCasa } from "@/hooks/use-casa";
import type { RegraCasa, TransacaoCasa } from "@/lib/queries/casa";
import { mesAtualSaoPaulo } from "@/lib/utils";

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[14px] border border-border bg-card-bg p-6">
      <h2 className="mb-4 text-sm font-semibold text-ink">{title}</h2>
      {children}
    </div>
  );
}

const classeOpcao =
  "flex w-full items-center gap-3 rounded-[10px] border border-border px-4 py-3 text-left hover:bg-muted";

/**
 * Casa (spec 036): visão agrupada das contas de categorias com subtipo
 * `casa`. Cadastra/edita contas, mas marcar como paga fica em Transações.
 */
export default function CasaPage() {
  const [mes, setMes] = useState(mesAtualSaoPaulo());
  const { data: resumo, isLoading, isError, refetch } = useResumoCasa(mes);

  const [escolhaAberta, setEscolhaAberta] = useState(false);
  const [regraDialogAberto, setRegraDialogAberto] = useState(false);
  const [regraEmEdicao, setRegraEmEdicao] = useState<RegraCasa | null>(null);
  const [avulsaDialogAberto, setAvulsaDialogAberto] = useState(false);
  const [avulsaEmEdicao, setAvulsaEmEdicao] = useState<AvulsaEmEdicao | null>(null);

  function novaRegra() {
    setEscolhaAberta(false);
    setRegraEmEdicao(null);
    setRegraDialogAberto(true);
  }

  function novaAvulsa() {
    setEscolhaAberta(false);
    setAvulsaEmEdicao(null);
    setAvulsaDialogAberto(true);
  }

  function editarRegra(regra: RegraCasa) {
    setRegraEmEdicao(regra);
    setRegraDialogAberto(true);
  }

  function editarAvulsa(transacao: TransacaoCasa) {
    setAvulsaEmEdicao({
      id: transacao.id,
      categoria_id: transacao.categoria_id,
      data: transacao.data,
      valor: transacao.valor,
      descricao: transacao.descricao,
    });
    setAvulsaDialogAberto(true);
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-[26px] font-semibold text-ink">Casa</h1>
        <Button
          type="button"
          onClick={() => setEscolhaAberta(true)}
          disabled={!resumo || resumo.sem_categorias}
        >
          <Plus className="size-4" />
          Nova conta
        </Button>
      </div>

      <div className="max-w-[220px] space-y-2">
        <Label htmlFor="mes">Mês</Label>
        <MonthInput id="mes" value={mes} onChange={setMes} />
      </div>

      {isLoading && <p className="text-sm text-ink-muted-text">Carregando...</p>}

      {isError && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-destructive">Não foi possível carregar a Casa.</p>
          <Button type="button" variant="outline" onClick={() => refetch()}>
            Tentar novamente
          </Button>
        </div>
      )}

      {resumo?.sem_categorias && (
        <div className="rounded-[14px] border border-border bg-card-bg p-6 text-sm text-ink-muted-text">
          Nenhuma categoria da casa ainda. Crie (ou edite) uma categoria de despesa com o
          subtipo <strong className="text-ink">Casa</strong> para ver suas contas aqui.{" "}
          <Link href="/categorias" className="font-medium text-accent-soft-text hover:underline">
            Ir para Categorias
          </Link>
        </div>
      )}

      {resumo && !resumo.sem_categorias && (
        <>
          <CasaTotais resumo={resumo} />

          <div className="grid gap-5 min-[980px]:grid-cols-[1fr_1fr]">
            <SectionCard title="Por categoria nos próximos 12 meses">
              <DespesasCategoriaPizza
                categorias={resumo.totais.distribuicao_12}
                mensagemVazia="Nenhuma conta da casa projetada nos próximos 12 meses."
              />
            </SectionCard>
            <SectionCard title="Dívidas da casa">
              <CasaDividasList dividas={resumo.dividas} />
            </SectionCard>
          </div>

          <SectionCard title="Lançamentos do mês">
            <CasaTransacoesList transacoes={resumo.transacoes} onEditar={editarAvulsa} />
          </SectionCard>

          <SectionCard title="Contas recorrentes">
            <CasaRegrasList regras={resumo.regras} onEditar={editarRegra} />
          </SectionCard>
        </>
      )}

      <Dialog open={escolhaAberta} onOpenChange={setEscolhaAberta}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova conta da casa</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-4">
            <button type="button" onClick={novaRegra} className={classeOpcao}>
              <Repeat className="size-5 shrink-0 text-ink-muted-text" />
              <span>
                <span className="block text-sm font-medium text-ink">Conta recorrente</span>
                <span className="block text-xs text-ink-muted-text">
                  Água, luz, internet — se repete todo mês.
                </span>
              </span>
            </button>
            <button type="button" onClick={novaAvulsa} className={classeOpcao}>
              <Receipt className="size-5 shrink-0 text-ink-muted-text" />
              <span>
                <span className="block text-sm font-medium text-ink">Despesa avulsa</span>
                <span className="block text-xs text-ink-muted-text">
                  Um móvel, um conserto — acontece uma vez.
                </span>
              </span>
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <RegraFormDialog
        open={regraDialogAberto}
        onOpenChange={setRegraDialogAberto}
        regra={regraEmEdicao}
        subtipoCategoria="casa"
      />
      <AvulsaFormDialog
        open={avulsaDialogAberto}
        onOpenChange={setAvulsaDialogAberto}
        avulsa={avulsaEmEdicao}
        subtipoCategoria="casa"
      />
    </div>
  );
}

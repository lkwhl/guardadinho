"use client";

import { useState } from "react";
import Link from "next/link";
import { ListChecks, Pencil, Plus } from "lucide-react";

import { ConfirmarPagamentoDialog } from "@/components/transacoes/confirmar-pagamento-dialog";
import { EditarReceitaEmMassaDialog } from "@/components/transacoes/editar-receita-em-massa-dialog";
import { GerarProjecaoDialog } from "@/components/transacoes/gerar-projecao-dialog";
import { TransacoesTable } from "@/components/transacoes/transacoes-table";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTransacoesPorMes } from "@/hooks/use-transacoes";
import type { Transacao } from "@/lib/schemas/transacao.schema";
import { cn, mesAtualSaoPaulo } from "@/lib/utils";

export default function TransacoesPage() {
  const [mes, setMes] = useState(mesAtualSaoPaulo());
  const { data: transacoes, isLoading, isError } = useTransacoesPorMes(mes);

  const [dialogGerarAberto, setDialogGerarAberto] = useState(false);
  const [dialogEdicaoMassaAberto, setDialogEdicaoMassaAberto] = useState(false);
  const [transacaoParaConfirmar, setTransacaoParaConfirmar] =
    useState<Transacao | null>(null);

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-[26px] font-semibold text-ink">Transações</h1>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/transacoes/projecoes"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            <ListChecks className="size-4" />
            Gerenciar projeções
          </Link>
          <Button
            type="button"
            variant="outline"
            onClick={() => setDialogEdicaoMassaAberto(true)}
          >
            <Pencil className="size-4" />
            Editar receita em massa
          </Button>
          <Button type="button" onClick={() => setDialogGerarAberto(true)}>
            <Plus className="size-4" />
            Gerar projeção
          </Button>
        </div>
      </div>

      <div className="max-w-[200px] space-y-2">
        <Label htmlFor="mes">Mês</Label>
        <Input
          id="mes"
          type="month"
          value={mes}
          onChange={(event) => setMes(event.target.value)}
        />
      </div>

      {isLoading && (
        <p className="text-sm text-ink-muted-text">Carregando transações...</p>
      )}

      {isError && (
        <p className="text-sm text-destructive">
          Não foi possível carregar as transações. Tente novamente.
        </p>
      )}

      {transacoes && transacoes.length === 0 && (
        <p className="text-sm text-ink-muted-text">
          Nenhuma transação neste mês ainda.
        </p>
      )}

      {transacoes && transacoes.length > 0 && (
        <TransacoesTable
          transacoes={transacoes}
          onConfirmar={setTransacaoParaConfirmar}
        />
      )}

      <GerarProjecaoDialog open={dialogGerarAberto} onOpenChange={setDialogGerarAberto} />
      <EditarReceitaEmMassaDialog
        open={dialogEdicaoMassaAberto}
        onOpenChange={setDialogEdicaoMassaAberto}
      />
      <ConfirmarPagamentoDialog
        open={!!transacaoParaConfirmar}
        onOpenChange={(open) => !open && setTransacaoParaConfirmar(null)}
        transacao={transacaoParaConfirmar}
      />
    </div>
  );
}

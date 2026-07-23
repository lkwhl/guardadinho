"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { ConfirmarPagamentoDialog } from "@/components/transacoes/confirmar-pagamento-dialog";
import { GerarProjecaoDialog } from "@/components/transacoes/gerar-projecao-dialog";
import { TransacoesTable } from "@/components/transacoes/transacoes-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTransacoesPorMes } from "@/hooks/use-transacoes";
import type { TransacaoComDetalhamento } from "@/lib/queries/transacoes";
import { mesAtualSaoPaulo } from "@/lib/utils";

export default function TransacoesPage() {
  const [mes, setMes] = useState(mesAtualSaoPaulo());
  const { data: transacoes, isLoading, isError } = useTransacoesPorMes(mes);

  const [dialogGerarAberto, setDialogGerarAberto] = useState(false);
  const [transacaoParaConfirmar, setTransacaoParaConfirmar] =
    useState<TransacaoComDetalhamento | null>(null);

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-[26px] font-semibold text-ink">Transações</h1>
        <Button type="button" onClick={() => setDialogGerarAberto(true)}>
          <Plus className="size-4" />
          Gerar projeção
        </Button>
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
      <ConfirmarPagamentoDialog
        open={!!transacaoParaConfirmar}
        onOpenChange={(open) => !open && setTransacaoParaConfirmar(null)}
        transacao={transacaoParaConfirmar}
      />
    </div>
  );
}

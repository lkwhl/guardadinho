"use client";

import { useEffect, useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useDividas, useQuitarAntecipadamente } from "@/hooks/use-dividas";
import { useMarcarComoPaga } from "@/hooks/use-transacoes";
import type { TransacaoComDetalhamento } from "@/lib/queries/transacoes";
import type { EstrategiaQuitacaoAntecipada } from "@/lib/schemas/quitacao-antecipada.schema";
import { calcularPlanoQuitacaoAntecipada } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const ESTRATEGIA_LABEL: Record<EstrategiaQuitacaoAntecipada, string> = {
  manter_valor_parcela: "Manter o valor da parcela (reduz a quantidade)",
  manter_quantidade_parcelas: "Manter a quantidade de parcelas (reduz o valor)",
};

interface ConfirmarPagamentoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transacao: TransacaoComDetalhamento | null;
}

interface FormValues {
  valor: number;
  valor_liquido: number;
  quitacao_antecipada: boolean;
  estrategia: EstrategiaQuitacaoAntecipada;
}

export function ConfirmarPagamentoDialog({
  open,
  onOpenChange,
  transacao,
}: ConfirmarPagamentoDialogProps) {
  const { data: dividas } = useDividas();
  const marcarComoPaga = useMarcarComoPaga();
  const quitarAntecipadamente = useQuitarAntecipadamente();
  const isPending = marcarComoPaga.isPending || quitarAntecipadamente.isPending;

  const divida = useMemo(
    () => dividas?.find((d) => d.id === transacao?.divida_id),
    [dividas, transacao]
  );

  const exigeValorLiquidoManual =
    transacao?.tipo === "receita" &&
    transacao.fonte_tipo !== null &&
    transacao.fonte_tipo !== "nota_fiscal";

  const { control, handleSubmit, reset } = useForm<FormValues>({
    defaultValues: {
      valor: 0,
      valor_liquido: 0,
      quitacao_antecipada: false,
      estrategia: "manter_quantidade_parcelas",
    },
  });

  const valorAtual = useWatch({ control, name: "valor" });
  const quitacaoAntecipadaHabilitada = useWatch({ control, name: "quitacao_antecipada" });
  const estrategiaAtual = useWatch({ control, name: "estrategia" });

  useEffect(() => {
    if (open && transacao) {
      reset({
        valor: transacao.valor,
        valor_liquido: transacao.valor_liquido ?? 0,
        quitacao_antecipada: false,
        estrategia: "manter_quantidade_parcelas",
      });
    }
  }, [open, transacao, reset]);

  // RF02 (spec 023): quitação antecipada só disponível para dívida ativa.
  const podeQuitarAntecipadamente = !!divida?.ativo;

  const plano =
    podeQuitarAntecipadamente && quitacaoAntecipadaHabilitada && divida
      ? calcularPlanoQuitacaoAntecipada({
          parcelasRestantesAntes: divida.parcelas_restantes,
          valorParcelaAtual: divida.valor_parcela,
          valorAbatido: valorAtual || 0,
          incluiTransacaoAtual: true,
          estrategia: estrategiaAtual,
        })
      : null;

  function onSubmit(data: FormValues) {
    if (!transacao) return;

    if (data.quitacao_antecipada && divida) {
      quitarAntecipadamente.mutate(
        {
          id: divida.id,
          input: {
            valor: data.valor,
            estrategia: plano?.quitada ? undefined : data.estrategia,
            transacao_id: transacao.id,
          },
        },
        {
          onSuccess: () => {
            toast.success(
              plano?.quitada
                ? "Dívida quitada antecipadamente"
                : "Pagamento confirmado e parcelas recalculadas"
            );
            onOpenChange(false);
          },
          onError: (error) => toast.error(error.message),
        }
      );
      return;
    }

    marcarComoPaga.mutate(
      {
        id: transacao.id,
        valor: data.valor,
        valorLiquido: exigeValorLiquidoManual ? data.valor_liquido : undefined,
      },
      {
        onSuccess: () => {
          toast.success("Transação marcada como paga");
          onOpenChange(false);
        },
        onError: (error) => toast.error(error.message),
      }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogHeader>
            <DialogTitle>Confirmar pagamento</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <p className="text-sm text-ink-muted-text">
              Confirme o valor real, se for diferente do projetado.
            </p>
            <div className="space-y-2">
              <Label htmlFor="valor">Valor</Label>
              <Controller
                control={control}
                name="valor"
                render={({ field }) => (
                  <CurrencyInput
                    id="valor"
                    value={field.value}
                    onChange={(value) => field.onChange(value ?? 0)}
                  />
                )}
              />
            </div>

            {exigeValorLiquidoManual && (
              <div className="space-y-2">
                <Label htmlFor="valor_liquido">Valor líquido</Label>
                <Controller
                  control={control}
                  name="valor_liquido"
                  render={({ field }) => (
                    <CurrencyInput
                      id="valor_liquido"
                      value={field.value}
                      onChange={(value) => field.onChange(value ?? 0)}
                    />
                  )}
                />
              </div>
            )}

            {podeQuitarAntecipadamente && (
              <div className="space-y-4 rounded-[10px] border border-border p-3.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="quitacao_antecipada">
                    Isso inclui quitação antecipada da dívida
                  </Label>
                  <Controller
                    control={control}
                    name="quitacao_antecipada"
                    render={({ field }) => (
                      <Switch
                        id="quitacao_antecipada"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    )}
                  />
                </div>

                {quitacaoAntecipadaHabilitada && plano && !plano.quitada && (
                  <div className="space-y-2">
                    <Label htmlFor="estrategia">Estratégia de recálculo</Label>
                    <Controller
                      control={control}
                      name="estrategia"
                      render={({ field }) => (
                        <Select id="estrategia" {...field}>
                          {Object.entries(ESTRATEGIA_LABEL).map(([valor, label]) => (
                            <option key={valor} value={valor}>
                              {label}
                            </option>
                          ))}
                        </Select>
                      )}
                    />
                    <p className="text-sm text-ink-muted-text">
                      Nova prévia: {plano.quantidade_parcelas_restantes}x de{" "}
                      {formatterMoeda.format(plano.valor_parcela)}
                    </p>
                  </div>
                )}

                {quitacaoAntecipadaHabilitada && plano?.quitada && (
                  <p className="text-sm text-ink-muted-text">
                    Este valor cobre o saldo restante — a dívida será quitada.
                  </p>
                )}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Salvando..." : "Confirmar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

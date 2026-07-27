"use client";

import { useEffect } from "react";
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
import { useQuitarAntecipadamente } from "@/hooks/use-dividas";
import type { DividaComStatus } from "@/lib/queries/dividas";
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

interface QuitacaoAntecipadaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  divida: DividaComStatus | null;
}

interface FormValues {
  valor: number;
  estrategia: EstrategiaQuitacaoAntecipada;
}

/**
 * Ação independente de quitação antecipada (RF10/RF11, spec 023) — abate o
 * saldo restante de uma dívida ativa sem exigir o pagamento de uma
 * transação específica; nenhuma transação é marcada como paga aqui.
 */
export function QuitacaoAntecipadaDialog({
  open,
  onOpenChange,
  divida,
}: QuitacaoAntecipadaDialogProps) {
  const quitarAntecipadamente = useQuitarAntecipadamente();

  const { control, handleSubmit, reset } = useForm<FormValues>({
    defaultValues: { valor: 0, estrategia: "manter_quantidade_parcelas" },
  });

  const valorAtual = useWatch({ control, name: "valor" });
  const estrategiaAtual = useWatch({ control, name: "estrategia" });

  useEffect(() => {
    if (open) {
      reset({ valor: 0, estrategia: "manter_quantidade_parcelas" });
    }
  }, [open, reset]);

  const plano =
    divida && valorAtual > 0
      ? calcularPlanoQuitacaoAntecipada({
          parcelasRestantesAntes: divida.parcelas_restantes,
          valorParcelaAtual: divida.valor_parcela,
          valorAbatido: valorAtual,
          incluiTransacaoAtual: false,
          estrategia: estrategiaAtual,
        })
      : null;

  function onSubmit(data: FormValues) {
    if (!divida) return;

    if (data.valor > 0 && !plano?.quitada && !data.estrategia) {
      toast.error("Escolha uma estratégia de recálculo");
      return;
    }

    quitarAntecipadamente.mutate(
      {
        id: divida.id,
        input: {
          valor: data.valor,
          estrategia: plano?.quitada ? undefined : data.estrategia,
        },
      },
      {
        onSuccess: () => {
          toast.success(
            plano?.quitada
              ? "Dívida quitada antecipadamente"
              : "Parcelas recalculadas"
          );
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
            <DialogTitle>Quitar antecipadamente {divida?.nome}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <p className="text-sm text-ink-muted-text">
              Informe o valor que deseja abater do saldo restante desta dívida.
            </p>

            <div className="space-y-2">
              <Label htmlFor="valor">Valor a abater</Label>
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

            {plano && !plano.quitada && (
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

            {plano?.quitada && (
              <p className="text-sm text-ink-muted-text">
                Este valor cobre o saldo restante — a dívida será quitada.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={quitarAntecipadamente.isPending}>
              {quitarAntecipadamente.isPending ? "Salvando..." : "Confirmar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

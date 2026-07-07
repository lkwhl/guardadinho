"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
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
import { useMarcarComoPaga } from "@/hooks/use-transacoes";
import type { TransacaoComDetalhamento } from "@/lib/queries/transacoes";

interface ConfirmarPagamentoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transacao: TransacaoComDetalhamento | null;
}

interface FormValues {
  valor: number;
}

export function ConfirmarPagamentoDialog({
  open,
  onOpenChange,
  transacao,
}: ConfirmarPagamentoDialogProps) {
  const marcarComoPaga = useMarcarComoPaga();

  const { control, handleSubmit, reset } = useForm<FormValues>({
    defaultValues: { valor: 0 },
  });

  useEffect(() => {
    if (open && transacao) {
      reset({ valor: transacao.valor });
    }
  }, [open, transacao, reset]);

  function onSubmit(data: FormValues) {
    if (!transacao) return;

    marcarComoPaga.mutate(
      { id: transacao.id, valor: data.valor },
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
            <p className="text-sm text-muted-foreground">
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
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={marcarComoPaga.isPending}>
              {marcarComoPaga.isPending ? "Salvando..." : "Confirmar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

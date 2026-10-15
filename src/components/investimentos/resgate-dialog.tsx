"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { DateInput } from "@/components/ui/date-input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCriarResgate } from "@/hooks/use-investimentos";
import { ResgateInputSchema, type ResgateInput } from "@/lib/schemas/investimento.schema";
import { DESCRICAO_MAX } from "@/lib/schemas/transacao.schema";
import { hojeSaoPaulo } from "@/lib/utils";

interface ResgateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Registro de resgate, sem transação (spec 037, RF08/RF09). */
export function ResgateDialog({ open, onOpenChange }: ResgateDialogProps) {
  const criar = useCriarResgate();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ResgateInput>({
    resolver: zodResolver(ResgateInputSchema),
  });

  useEffect(() => {
    if (open) {
      reset({ data: hojeSaoPaulo(), valor: undefined as unknown as number, descricao: null });
    }
  }, [open, reset]);

  function onSubmit(data: ResgateInput) {
    criar.mutate(data, {
      onSuccess: () => {
        toast.success("Resgate registrado");
        onOpenChange(false);
      },
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogHeader>
            <DialogTitle>Registrar resgate</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="resgate_descricao">Descrição (opcional)</Label>
              <Input
                id="resgate_descricao"
                maxLength={DESCRICAO_MAX}
                aria-invalid={!!errors.descricao}
                {...register("descricao", {
                  setValueAs: (valor: string | null) => (valor ? valor : null),
                })}
              />
              {errors.descricao && (
                <p className="text-sm text-destructive">{errors.descricao.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 min-[980px]:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="resgate_valor">Valor</Label>
                <Controller
                  control={control}
                  name="valor"
                  render={({ field }) => (
                    <CurrencyInput
                      id="resgate_valor"
                      aria-invalid={!!errors.valor}
                      value={field.value ?? null}
                      onChange={field.onChange}
                    />
                  )}
                />
                {errors.valor && (
                  <p className="text-sm text-destructive">{errors.valor.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="resgate_data">Data</Label>
                <Controller
                  control={control}
                  name="data"
                  render={({ field }) => (
                    <DateInput
                      id="resgate_data"
                      aria-invalid={!!errors.data}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
                {errors.data && (
                  <p className="text-sm text-destructive">{errors.data.message}</p>
                )}
              </div>
            </div>
            <p className="text-xs text-ink-muted-text">
              O resgate só reduz o valor guardado — não vira receita nem aparece em Transações.
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={criar.isPending}>
              {criar.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

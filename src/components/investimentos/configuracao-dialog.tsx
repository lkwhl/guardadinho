"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSalvarConfiguracaoInvestimentos } from "@/hooks/use-investimentos";
import {
  ConfiguracaoInvestimentosInputSchema,
  type ConfiguracaoInvestimentos,
  type ConfiguracaoInvestimentosInput,
} from "@/lib/schemas/investimento.schema";

interface ConfiguracaoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  configuracao: ConfiguracaoInvestimentos;
}

/** Saldo inicial, meta, verba mensal e dia do ciclo (spec 037, RF16). */
export function ConfiguracaoDialog({ open, onOpenChange, configuracao }: ConfiguracaoDialogProps) {
  const salvar = useSalvarConfiguracaoInvestimentos();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ConfiguracaoInvestimentosInput>({
    resolver: zodResolver(ConfiguracaoInvestimentosInputSchema),
  });

  useEffect(() => {
    if (open) reset(configuracao);
  }, [open, configuracao, reset]);

  function onSubmit(data: ConfiguracaoInvestimentosInput) {
    salvar.mutate(data, {
      onSuccess: () => {
        toast.success("Configuração salva");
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
            <DialogTitle>Configurar investimentos</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="saldo_inicial">Saldo inicial guardado</Label>
              <Controller
                control={control}
                name="saldo_inicial"
                render={({ field }) => (
                  <CurrencyInput
                    id="saldo_inicial"
                    aria-invalid={!!errors.saldo_inicial}
                    value={field.value ?? null}
                    onChange={(valor) => field.onChange(valor ?? 0)}
                  />
                )}
              />
              <p className="text-xs text-ink-muted-text">
                O que você já tinha guardado antes de usar o app.
              </p>
              {errors.saldo_inicial && (
                <p className="text-sm text-destructive">{errors.saldo_inicial.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="meta_valor">Meta (opcional)</Label>
              <Controller
                control={control}
                name="meta_valor"
                render={({ field }) => (
                  <CurrencyInput
                    id="meta_valor"
                    aria-invalid={!!errors.meta_valor}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              {errors.meta_valor && (
                <p className="text-sm text-destructive">{errors.meta_valor.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 min-[980px]:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="verba_mensal">Verba mensal de gastos (opcional)</Label>
                <Controller
                  control={control}
                  name="verba_mensal"
                  render={({ field }) => (
                    <CurrencyInput
                      id="verba_mensal"
                      aria-invalid={!!errors.verba_mensal}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
                {errors.verba_mensal && (
                  <p className="text-sm text-destructive">{errors.verba_mensal.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="dia_inicio_ciclo">Dia de início do ciclo</Label>
                <Input
                  id="dia_inicio_ciclo"
                  type="number"
                  min={1}
                  max={31}
                  aria-invalid={!!errors.dia_inicio_ciclo}
                  {...register("dia_inicio_ciclo", { valueAsNumber: true })}
                />
                {errors.dia_inicio_ciclo && (
                  <p className="text-sm text-destructive">{errors.dia_inicio_ciclo.message}</p>
                )}
              </div>
            </div>
            <p className="text-xs text-ink-muted-text">
              Ex.: R$ 1.200 do dia 10 ao dia 10. Dias que não existem no mês usam o último dia.
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={salvar.isPending}>
              {salvar.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

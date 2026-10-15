"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { Campo, ErroCampo, Label } from "@/components/ui/label";
import { SheetFormulario } from "@/components/ui/sheet-formulario";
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

/**
 * Saldo inicial, meta, verba mensal e dia do ciclo (spec 037, RF16) em sheet
 * de tela cheia (spec 038, RF52).
 */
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
    <SheetFormulario
      open={open}
      onOpenChange={onOpenChange}
      titulo="Configurar investimentos"
      onSubmit={handleSubmit(onSubmit)}
      salvando={salvar.isPending}
    >
      <Campo>
        <Label htmlFor="saldo_inicial">Saldo inicial guardado</Label>
        <Controller
          control={control}
          name="saldo_inicial"
          render={({ field }) => (
            <CurrencyInput
              id="saldo_inicial"
              aria-invalid={!!errors.saldo_inicial}
              aria-describedby="saldo_inicial_dica"
              value={field.value ?? null}
              onChange={(valor) => field.onChange(valor ?? 0)}
            />
          )}
        />
        <p id="saldo_inicial_dica" className="text-[13px] leading-[18px] text-text-3">
          O que você já tinha guardado antes de usar o app.
        </p>
        <ErroCampo>{errors.saldo_inicial?.message}</ErroCampo>
      </Campo>

      <Campo>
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
        <ErroCampo>{errors.meta_valor?.message}</ErroCampo>
      </Campo>

      <Campo>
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
        <ErroCampo>{errors.verba_mensal?.message}</ErroCampo>
      </Campo>

      <Campo>
        <Label htmlFor="dia_inicio_ciclo">Dia de início do ciclo</Label>
        <Input
          id="dia_inicio_ciclo"
          type="number"
          inputMode="numeric"
          min={1}
          max={31}
          aria-invalid={!!errors.dia_inicio_ciclo}
          aria-describedby="dia_inicio_ciclo_dica"
          {...register("dia_inicio_ciclo", { valueAsNumber: true })}
        />
        <p id="dia_inicio_ciclo_dica" className="text-[13px] leading-[18px] text-text-3">
          Ex.: R$ 1.200 do dia 10 ao dia 10. Dias que não existem no mês usam o último dia.
        </p>
        <ErroCampo>{errors.dia_inicio_ciclo?.message}</ErroCampo>
      </Campo>
    </SheetFormulario>
  );
}

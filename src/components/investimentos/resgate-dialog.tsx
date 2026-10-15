"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { CurrencyInput } from "@/components/ui/currency-input";
import { DateInput } from "@/components/ui/date-input";
import { Input } from "@/components/ui/input";
import { Campo, ErroCampo, Label } from "@/components/ui/label";
import { SheetFormulario } from "@/components/ui/sheet-formulario";
import { useCriarResgate } from "@/hooks/use-investimentos";
import { ResgateInputSchema, type ResgateInput } from "@/lib/schemas/investimento.schema";
import { DESCRICAO_MAX } from "@/lib/schemas/transacao.schema";
import { hojeSaoPaulo } from "@/lib/utils";

interface ResgateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Registro de resgate, sem transação (spec 037, RF08/RF09), em sheet de
 * tela cheia (spec 038, RF52).
 */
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
    <SheetFormulario
      open={open}
      onOpenChange={onOpenChange}
      titulo="Registrar resgate"
      onSubmit={handleSubmit(onSubmit)}
      salvando={criar.isPending}
    >
      <Campo>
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
        <ErroCampo>{errors.valor?.message}</ErroCampo>
      </Campo>

      <Campo>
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
        <ErroCampo>{errors.data?.message}</ErroCampo>
      </Campo>

      <Campo>
        <Label htmlFor="resgate_descricao">Descrição (opcional)</Label>
        <Input
          id="resgate_descricao"
          maxLength={DESCRICAO_MAX}
          aria-invalid={!!errors.descricao}
          {...register("descricao", {
            setValueAs: (valor: string | null) => (valor ? valor : null),
          })}
        />
        <ErroCampo>{errors.descricao?.message}</ErroCampo>
      </Campo>

      <p className="text-[13px] leading-[18px] text-text-3">
        O resgate só reduz o valor guardado — não vira receita nem aparece em Transações.
      </p>
    </SheetFormulario>
  );
}

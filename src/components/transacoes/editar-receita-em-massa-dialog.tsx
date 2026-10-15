"use client";

import { useEffect, useState } from "react";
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
import { MonthInput } from "@/components/ui/month-input";
import { Select } from "@/components/ui/select";
import { useFontesRenda } from "@/hooks/use-fontes-renda";
import {
  useEditarReceitaEmMassa,
  usePreviewReceitaEmMassa,
} from "@/hooks/use-receita-em-massa";
import { mesAtualSaoPaulo } from "@/lib/utils";

const CENARIO_VALOR = "cenario";

interface EditarReceitaEmMassaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface FormValues {
  fonte: string;
  mes_inicio: string;
  mes_fim: string;
  valor: number | null;
  valor_liquido: number | null;
}

const VALORES_PADRAO: FormValues = {
  fonte: "",
  mes_inicio: mesAtualSaoPaulo(),
  mes_fim: mesAtualSaoPaulo(),
  valor: null,
  valor_liquido: null,
};

export function EditarReceitaEmMassaDialog({
  open,
  onOpenChange,
}: EditarReceitaEmMassaDialogProps) {
  const { data: fontesRenda } = useFontesRenda();
  const editar = useEditarReceitaEmMassa();
  const [erro, setErro] = useState<string | null>(null);

  const { control, register, handleSubmit, watch, reset, formState } =
    useForm<FormValues>({ defaultValues: VALORES_PADRAO });

  useEffect(() => {
    if (open) {
      reset(VALORES_PADRAO);
      setErro(null);
    }
  }, [open, reset]);

  const fonte = watch("fonte");
  const mesInicio = watch("mes_inicio");
  const mesFim = watch("mes_fim");

  const fonteSelecionada =
    fonte && fonte !== CENARIO_VALOR
      ? (fontesRenda?.find((f) => f.id === fonte) ?? null)
      : null;
  const exigeValorLiquido = fonte === CENARIO_VALOR || fonteSelecionada?.tipo !== "nota_fiscal";
  const ocultarValorBruto = !!fonteSelecionada && fonteSelecionada.tipo !== "nota_fiscal";

  const previewHabilitado = !!fonte && !!mesInicio && !!mesFim && mesFim >= mesInicio;
  const preview = usePreviewReceitaEmMassa(
    fonte === CENARIO_VALOR ? null : fonte || null,
    mesInicio,
    mesFim,
    previewHabilitado
  );

  function onSubmit(data: FormValues) {
    const valorFinal = ocultarValorBruto ? data.valor_liquido : data.valor;
    if (!data.fonte || valorFinal === null) return;
    setErro(null);

    editar.mutate(
      {
        income_source_id: data.fonte === CENARIO_VALOR ? null : data.fonte,
        mes_inicio: data.mes_inicio,
        mes_fim: data.mes_fim,
        valor: valorFinal,
        valor_liquido: exigeValorLiquido ? (data.valor_liquido ?? undefined) : undefined,
      },
      {
        onSuccess: (resultado) => {
          toast.success(
            `${resultado.transacoes_atualizadas} transação(ões) atualizada(s)`
          );
          onOpenChange(false);
        },
        onError: (error) => {
          setErro(error.message);
          toast.error(error.message);
        },
      }
    );
  }

  const podeConfirmar =
    !!fonte &&
    !!mesInicio &&
    !!mesFim &&
    mesFim >= mesInicio &&
    (ocultarValorBruto
      ? !!watch("valor_liquido")
      : !!watch("valor") && (!exigeValorLiquido || !!watch("valor_liquido")));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogHeader>
            <DialogTitle>Editar receita em massa</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="fonte">Fonte de renda</Label>
              <Select id="fonte" {...register("fonte")}>
                <option value="">Selecione</option>
                <option value={CENARIO_VALOR}>Cenário (sem fonte)</option>
                {fontesRenda?.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nome}
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-4 min-[980px]:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="mes_inicio">Mês inicial</Label>
                <Controller
                  control={control}
                  name="mes_inicio"
                  render={({ field }) => (
                    <MonthInput id="mes_inicio" value={field.value} onChange={field.onChange} />
                  )}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mes_fim">Mês final</Label>
                <Controller
                  control={control}
                  name="mes_fim"
                  render={({ field }) => (
                    <MonthInput id="mes_fim" value={field.value} onChange={field.onChange} />
                  )}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 min-[980px]:grid-cols-2">
              {!ocultarValorBruto && (
                <div className="space-y-2">
                  <Label htmlFor="valor">Novo valor total</Label>
                  <Controller
                    control={control}
                    name="valor"
                    render={({ field }) => (
                      <CurrencyInput id="valor" value={field.value} onChange={field.onChange} />
                    )}
                  />
                </div>
              )}

              {exigeValorLiquido && (
                <div className="space-y-2">
                  <Label htmlFor="valor_liquido">Novo valor líquido</Label>
                  <Controller
                    control={control}
                    name="valor_liquido"
                    render={({ field }) => (
                      <CurrencyInput
                        id="valor_liquido"
                        value={field.value}
                        onChange={field.onChange}
                      />
                    )}
                  />
                </div>
              )}
            </div>

            {previewHabilitado && (
              <p className="text-sm text-ink-muted-text">
                {preview.isLoading
                  ? "Calculando transações afetadas..."
                  : `${preview.data?.quantidade ?? 0} transação(ões) de ${mesInicio} a ${mesFim} serão alteradas.`}
              </p>
            )}

            {erro && <p className="text-sm text-destructive">{erro}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={!podeConfirmar || editar.isPending || formState.isSubmitting}
            >
              {editar.isPending ? "Salvando..." : "Aplicar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { CategoriaSelect } from "@/components/categorias/categoria-select";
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
import { MonthInput } from "@/components/ui/month-input";
import { mesAtualSaoPaulo } from "@/lib/utils";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useGerarProjecao } from "@/hooks/use-projecao";
import {
  MaterializarProjecaoInputSchema,
  type MaterializarProjecaoInput,
} from "@/lib/schemas/projecao.schema";

interface GerarProjecaoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const TIPO_CENARIO_LABEL: Record<"nota_fiscal" | "mei" | "outro" | "clt", string> = {
  nota_fiscal: "PJ (ME)",
  mei: "MEI",
  clt: "CLT",
  outro: "Outros",
};

const VALORES_PADRAO: MaterializarProjecaoInput = {
  meses: 1,
  mes_inicial: undefined,
  cenario: null,
};

export function GerarProjecaoDialog({ open, onOpenChange }: GerarProjecaoDialogProps) {
  const gerar = useGerarProjecao();
  const [usarCenario, setUsarCenario] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<MaterializarProjecaoInput>({
    resolver: zodResolver(MaterializarProjecaoInputSchema),
    defaultValues: VALORES_PADRAO,
  });

  const tipoCenario = watch("cenario.tipo") ?? "nota_fiscal";
  const exigeValorLiquidoCenario = tipoCenario !== "nota_fiscal";
  const mostrarValorBrutoCenario = tipoCenario === "nota_fiscal";

  useEffect(() => {
    if (open) reset(VALORES_PADRAO);
  }, [open, reset]);

  function fechar() {
    setUsarCenario(false);
    onOpenChange(false);
  }

  function onSubmit(data: MaterializarProjecaoInput) {
    gerar.mutate(
      {
        meses: data.meses,
        mes_inicial: data.mes_inicial || undefined,
        cenario: usarCenario
          ? {
              ...data.cenario!,
              valor_bruto:
                (data.cenario!.tipo ?? "nota_fiscal") === "nota_fiscal"
                  ? data.cenario!.valor_bruto
                  : undefined,
              valor_liquido:
                (data.cenario!.tipo ?? "nota_fiscal") === "nota_fiscal"
                  ? undefined
                  : data.cenario!.valor_liquido,
            }
          : null,
      },
      {
        onSuccess: (resultado) => {
          toast.success(`${resultado.transacoes_criadas} transação(ões) gerada(s)`);
          resultado.avisos.forEach((aviso) => toast.warning(aviso));
          fechar();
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
            <DialogTitle>Gerar projeção</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 gap-4 min-[980px]:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="meses">Quantos meses (1–12)</Label>
                <Input
                  id="meses"
                  type="number"
                  min={1}
                  max={12}
                  aria-invalid={!!errors.meses}
                  {...register("meses", { valueAsNumber: true })}
                />
                {errors.meses && (
                  <p className="text-sm text-destructive">{errors.meses.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="mes_inicial">Mês inicial (opcional)</Label>
                <Controller
                  control={control}
                  name="mes_inicial"
                  render={({ field }) => (
                    <MonthInput
                      id="mes_inicial"
                      placeholder="Mês atual"
                      min={mesAtualSaoPaulo()}
                      aria-invalid={!!errors.mes_inicial}
                      value={field.value ?? ""}
                      onChange={field.onChange}
                    />
                  )}
                />
                {errors.mes_inicial && (
                  <p className="text-sm text-destructive">
                    {errors.mes_inicial.message}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-4">
              <div>
                <Label htmlFor="usar_cenario">Simular salário desejado</Label>
                <p className="text-xs text-ink-muted-text">
                  Substitui as fontes de renda cadastradas só nesta execução.
                </p>
              </div>
              <Switch
                id="usar_cenario"
                checked={usarCenario}
                onCheckedChange={setUsarCenario}
              />
            </div>

            {usarCenario && (
              <div className="grid grid-cols-1 gap-4 min-[980px]:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="cenario_tipo">Tipo</Label>
                  <Select id="cenario_tipo" {...register("cenario.tipo")}>
                    {Object.entries(TIPO_CENARIO_LABEL).map(([valor, label]) => (
                      <option key={valor} value={valor}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cenario_categoria_id">Categoria</Label>
                  <Controller
                    control={control}
                    name="cenario.categoria_id"
                    render={({ field }) => (
                      <CategoriaSelect
                        id="cenario_categoria_id"
                        tipo="receita"
                        aria-invalid={!!errors.cenario?.categoria_id}
                        value={field.value ?? ""}
                        onChange={field.onChange}
                      />
                    )}
                  />
                  {errors.cenario?.categoria_id && (
                    <p className="text-sm text-destructive">
                      {errors.cenario.categoria_id.message}
                    </p>
                  )}
                </div>

                {mostrarValorBrutoCenario && (
                  <div className="space-y-2">
                    <Label htmlFor="cenario_valor_bruto">Valor total da nota</Label>
                    <Controller
                      control={control}
                      name="cenario.valor_bruto"
                      render={({ field }) => (
                        <CurrencyInput
                          id="cenario_valor_bruto"
                          aria-invalid={!!errors.cenario?.valor_bruto}
                          value={field.value ?? null}
                          onChange={field.onChange}
                        />
                      )}
                    />
                    {errors.cenario?.valor_bruto && (
                      <p className="text-sm text-destructive">
                        {errors.cenario.valor_bruto.message}
                      </p>
                    )}
                  </div>
                )}

                {exigeValorLiquidoCenario && (
                  <div className="space-y-2">
                    <Label htmlFor="cenario_valor_liquido">Valor líquido</Label>
                    <Controller
                      control={control}
                      name="cenario.valor_liquido"
                      render={({ field }) => (
                        <CurrencyInput
                          id="cenario_valor_liquido"
                          aria-invalid={!!errors.cenario?.valor_liquido}
                          value={field.value ?? null}
                          onChange={field.onChange}
                        />
                      )}
                    />
                    {errors.cenario?.valor_liquido && (
                      <p className="text-sm text-destructive">
                        {errors.cenario.valor_liquido.message}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={fechar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={gerar.isPending}>
              {gerar.isPending ? "Gerando..." : "Gerar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

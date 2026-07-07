"use client";

import { useEffect, useState } from "react";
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
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useCategorias } from "@/hooks/use-categorias";
import { useGerarProjecao } from "@/hooks/use-projecao";
import {
  MaterializarProjecaoInputSchema,
  type MaterializarProjecaoInput,
} from "@/lib/schemas/projecao.schema";

interface GerarProjecaoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const VALORES_PADRAO: MaterializarProjecaoInput = {
  meses: 1,
  mes_inicial: undefined,
  cenario: null,
};

export function GerarProjecaoDialog({ open, onOpenChange }: GerarProjecaoDialogProps) {
  const { data: categorias } = useCategorias();
  const gerar = useGerarProjecao();
  const [usarCenario, setUsarCenario] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MaterializarProjecaoInput>({
    resolver: zodResolver(MaterializarProjecaoInputSchema),
    defaultValues: VALORES_PADRAO,
  });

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
        cenario: usarCenario ? data.cenario : null,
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

  const categoriasReceita = categorias?.filter((c) => c.tipo === "receita");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogHeader>
            <DialogTitle>Gerar projeção</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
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
                <Input
                  id="mes_inicial"
                  type="month"
                  {...register("mes_inicial", {
                    setValueAs: (value) => (value === "" ? undefined : value),
                  })}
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
                <p className="text-xs text-muted-foreground">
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
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="cenario_valor_bruto">Valor bruto da nota fiscal</Label>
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

                <div className="space-y-2">
                  <Label htmlFor="cenario_categoria_id">Categoria</Label>
                  <Select
                    id="cenario_categoria_id"
                    aria-invalid={!!errors.cenario?.categoria_id}
                    {...register("cenario.categoria_id")}
                  >
                    <option value="">Selecione</option>
                    {categoriasReceita?.map((categoria) => (
                      <option key={categoria.id} value={categoria.id}>
                        {categoria.nome}
                      </option>
                    ))}
                  </Select>
                  {errors.cenario?.categoria_id && (
                    <p className="text-sm text-destructive">
                      {errors.cenario.categoria_id.message}
                    </p>
                  )}
                </div>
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

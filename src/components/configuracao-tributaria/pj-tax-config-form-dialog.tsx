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
import {
  useAtualizarVigenciaAtual,
  useCriarVigenciaTributaria,
} from "@/hooks/use-pj-tax-config";
import {
  criarPjTaxConfigFormSchema,
  type PjTaxConfig,
  type PjTaxConfigForm,
} from "@/lib/schemas/pj-tax-config.schema";

interface PjTaxConfigFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** "nova" fecha a vigência atual (se houver) e abre outra; "editar" corrige
   * a vigência atual em vigor, sem mexer em vigencia_inicio. */
  modo: "nova" | "editar";
  /** true quando não existe nenhuma vigência ainda (RF09, spec 003) — exige
   * data manual. Só se aplica a modo "nova". */
  exigeVigenciaInicio: boolean;
  /** vigência atual, usada para pré-preencher o formulário em modo "editar". */
  vigenciaAtual?: PjTaxConfig | null;
}

const VALORES_PADRAO: PjTaxConfigForm = {
  inss_percentual: 0,
  simples_percentual: 0,
  valor_prolabore: 0,
  vigencia_inicio: null,
};

export function PjTaxConfigFormDialog({
  open,
  onOpenChange,
  modo,
  exigeVigenciaInicio,
  vigenciaAtual,
}: PjTaxConfigFormDialogProps) {
  const criar = useCriarVigenciaTributaria();
  const atualizar = useAtualizarVigenciaAtual();
  const isEditing = modo === "editar";
  const isPending = criar.isPending || atualizar.isPending;

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PjTaxConfigForm>({
    resolver: zodResolver(criarPjTaxConfigFormSchema(!isEditing && exigeVigenciaInicio)),
    defaultValues: VALORES_PADRAO,
  });

  useEffect(() => {
    if (!open) return;

    if (isEditing && vigenciaAtual) {
      reset({
        inss_percentual: vigenciaAtual.inss_percentual * 100,
        simples_percentual: vigenciaAtual.simples_percentual * 100,
        valor_prolabore: vigenciaAtual.valor_prolabore,
        vigencia_inicio: null,
      });
    } else {
      reset(VALORES_PADRAO);
    }
  }, [open, isEditing, vigenciaAtual, reset]);

  function onSubmit(data: PjTaxConfigForm) {
    const input = {
      inss_percentual: data.inss_percentual / 100,
      simples_percentual: data.simples_percentual / 100,
      valor_prolabore: data.valor_prolabore,
      vigencia_inicio: data.vigencia_inicio,
    };
    const onSuccess = () => {
      toast.success(
        isEditing ? "Vigência atual corrigida" : "Configuração tributária atualizada"
      );
      onOpenChange(false);
    };
    const onError = (error: Error) => toast.error(error.message);

    if (isEditing) {
      atualizar.mutate(input, { onSuccess, onError });
    } else {
      criar.mutate(input, { onSuccess, onError });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogHeader>
            <DialogTitle>
              {isEditing
                ? "Editar vigência atual"
                : exigeVigenciaInicio
                  ? "Primeira configuração tributária"
                  : "Atualizar configuração tributária"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {!isEditing && !exigeVigenciaInicio && (
              <p className="text-sm text-muted-foreground">
                A vigência atual será encerrada hoje e a nova passa a valer
                a partir de amanhã.
              </p>
            )}

            {isEditing && (
              <p className="text-sm text-muted-foreground">
                Corrige os valores da vigência em vigor, sem abrir uma nova
                nem alterar a data de início.
              </p>
            )}

            <div className="space-y-2">
              <Label htmlFor="valor_prolabore">Pró-labore (R$)</Label>
              <Controller
                control={control}
                name="valor_prolabore"
                render={({ field }) => (
                  <CurrencyInput
                    id="valor_prolabore"
                    aria-invalid={!!errors.valor_prolabore}
                    value={field.value}
                    onChange={(value) => field.onChange(value ?? 0)}
                  />
                )}
              />
              {errors.valor_prolabore && (
                <p className="text-sm text-destructive">
                  {errors.valor_prolabore.message}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Valor retirado da nota fiscal como pró-labore, sujeito a
                INSS. O restante da nota fiscal é distribuição de lucros.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="inss_percentual">INSS (%)</Label>
                <Input
                  id="inss_percentual"
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  aria-invalid={!!errors.inss_percentual}
                  {...register("inss_percentual", { valueAsNumber: true })}
                />
                {errors.inss_percentual && (
                  <p className="text-sm text-destructive">
                    {errors.inss_percentual.message}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Aplicado sobre o pró-labore.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="simples_percentual">Simples Nacional (%)</Label>
                <Input
                  id="simples_percentual"
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  aria-invalid={!!errors.simples_percentual}
                  {...register("simples_percentual", { valueAsNumber: true })}
                />
                {errors.simples_percentual && (
                  <p className="text-sm text-destructive">
                    {errors.simples_percentual.message}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Aplicado sobre o valor bruto da nota fiscal.
                </p>
              </div>
            </div>

            {!isEditing && exigeVigenciaInicio && (
              <div className="space-y-2">
                <Label htmlFor="vigencia_inicio">Início da vigência</Label>
                <Input
                  id="vigencia_inicio"
                  type="date"
                  aria-invalid={!!errors.vigencia_inicio}
                  {...register("vigencia_inicio", {
                    setValueAs: (value) => (value === "" ? null : value),
                  })}
                />
                {errors.vigencia_inicio && (
                  <p className="text-sm text-destructive">
                    {errors.vigencia_inicio.message}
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
              {isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

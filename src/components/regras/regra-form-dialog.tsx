"use client";

import { useEffect } from "react";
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
import { DateInput } from "@/components/ui/date-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useAtualizarRegra, useCriarRegra } from "@/hooks/use-regras";
import type { SubtipoCategoria } from "@/lib/schemas/categoria.schema";
import {
  RecurringRuleInputSchema,
  type RecurringRule,
  type RecurringRuleInput,
} from "@/lib/schemas/regra.schema";

const FREQUENCIA_LABEL: Record<RecurringRuleInput["frequencia"], string> = {
  mensal: "Mensal",
  quinzenal: "Quinzenal",
  semanal: "Semanal",
  anual: "Anual",
};

interface RegraFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  regra?: RecurringRule | null;
  /** Restringe a categoria a um subtipo, validado também no servidor (spec 036). */
  subtipoCategoria?: SubtipoCategoria;
}

const VALORES_PADRAO: RecurringRuleInput = {
  categoria_id: "",
  nome: "",
  tipo_valor: "fixo",
  valor_fixo: null,
  valor_estimado: null,
  dia_vencimento: 1,
  frequencia: "mensal",
  data_inicio: "",
  data_fim: null,
  ativo: true,
  essencial: false,
};

export function RegraFormDialog({
  open,
  onOpenChange,
  regra,
  subtipoCategoria,
}: RegraFormDialogProps) {
  const criar = useCriarRegra(subtipoCategoria);
  const atualizar = useAtualizarRegra(subtipoCategoria);
  const isEditing = !!regra;
  const isPending = criar.isPending || atualizar.isPending;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<RecurringRuleInput>({
    resolver: zodResolver(RecurringRuleInputSchema),
    defaultValues: VALORES_PADRAO,
  });

  const tipoValor = watch("tipo_valor");

  // Valor estimado só existe em conta variável (RF15, spec 034).
  useEffect(() => {
    if (tipoValor === "fixo") setValue("valor_estimado", null);
  }, [tipoValor, setValue]);

  useEffect(() => {
    if (open) {
      reset(
        regra
          ? {
              categoria_id: regra.categoria_id,
              nome: regra.nome,
              tipo_valor: regra.tipo_valor,
              valor_fixo: regra.valor_fixo,
              valor_estimado: regra.valor_estimado,
              dia_vencimento: regra.dia_vencimento,
              frequencia: regra.frequencia,
              data_inicio: regra.data_inicio,
              data_fim: regra.data_fim,
              ativo: regra.ativo,
              essencial: regra.essencial,
            }
          : VALORES_PADRAO
      );
    }
  }, [open, regra, reset]);

  function onSubmit(data: RecurringRuleInput) {
    const onSuccess = () => {
      toast.success(isEditing ? "Regra atualizada" : "Regra criada");
      onOpenChange(false);
    };
    const onError = (error: Error) => toast.error(error.message);

    if (isEditing && regra) {
      atualizar.mutate({ id: regra.id, input: data }, { onSuccess, onError });
    } else {
      criar.mutate(data, { onSuccess, onError });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogHeader>
            <DialogTitle>
              {isEditing ? "Editar regra recorrente" : "Nova regra recorrente"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="nome">Nome</Label>
              <Input id="nome" aria-invalid={!!errors.nome} {...register("nome")} />
              {errors.nome && (
                <p className="text-sm text-destructive">{errors.nome.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="categoria_id">Categoria</Label>
              <Controller
                control={control}
                name="categoria_id"
                render={({ field }) => (
                  <CategoriaSelect
                    id="categoria_id"
                    tipo="despesa"
                    subtipo={subtipoCategoria}
                    aria-invalid={!!errors.categoria_id}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              {errors.categoria_id && (
                <p className="text-sm text-destructive">
                  {errors.categoria_id.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 min-[980px]:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tipo_valor">Tipo de valor</Label>
                <Select
                  id="tipo_valor"
                  aria-invalid={!!errors.tipo_valor}
                  {...register("tipo_valor")}
                >
                  <option value="fixo">Fixo</option>
                  <option value="variavel">Variável</option>
                </Select>
                {errors.tipo_valor && (
                  <p className="text-sm text-destructive">
                    {errors.tipo_valor.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="frequencia">Frequência</Label>
                <Select
                  id="frequencia"
                  aria-invalid={!!errors.frequencia}
                  {...register("frequencia")}
                >
                  {Object.entries(FREQUENCIA_LABEL).map(([valor, label]) => (
                    <option key={valor} value={valor}>
                      {label}
                    </option>
                  ))}
                </Select>
                {errors.frequencia && (
                  <p className="text-sm text-destructive">
                    {errors.frequencia.message}
                  </p>
                )}
              </div>
            </div>

            {tipoValor === "fixo" && (
              <div className="space-y-2">
                <Label htmlFor="valor_fixo">Valor fixo</Label>
                <Controller
                  control={control}
                  name="valor_fixo"
                  render={({ field }) => (
                    <CurrencyInput
                      id="valor_fixo"
                      aria-invalid={!!errors.valor_fixo}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
                {errors.valor_fixo && (
                  <p className="text-sm text-destructive">
                    {errors.valor_fixo.message}
                  </p>
                )}
              </div>
            )}

            {tipoValor === "variavel" && (
              <div className="space-y-2">
                <Label htmlFor="valor_estimado">Valor estimado (opcional)</Label>
                <Controller
                  control={control}
                  name="valor_estimado"
                  render={({ field }) => (
                    <CurrencyInput
                      id="valor_estimado"
                      aria-invalid={!!errors.valor_estimado}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
                <p className="text-sm text-ink-muted-text">
                  Usado na projeção até existir um lançamento confirmado; depois vale a
                  média dos últimos lançamentos.
                </p>
                {errors.valor_estimado && (
                  <p className="text-sm text-destructive">
                    {errors.valor_estimado.message}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="dia_vencimento">Dia do vencimento</Label>
              <Input
                id="dia_vencimento"
                type="number"
                min={1}
                max={31}
                aria-invalid={!!errors.dia_vencimento}
                {...register("dia_vencimento", { valueAsNumber: true })}
              />
              {errors.dia_vencimento && (
                <p className="text-sm text-destructive">
                  {errors.dia_vencimento.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 min-[980px]:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="data_inicio">Início da vigência</Label>
                <Controller
                  control={control}
                  name="data_inicio"
                  render={({ field }) => (
                    <DateInput
                      id="data_inicio"
                      aria-invalid={!!errors.data_inicio}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
                {errors.data_inicio && (
                  <p className="text-sm text-destructive">
                    {errors.data_inicio.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="data_fim">Fim da vigência (opcional)</Label>
                <Controller
                  control={control}
                  name="data_fim"
                  render={({ field }) => (
                    <DateInput
                      id="data_fim"
                      opcional
                      aria-invalid={!!errors.data_fim}
                      value={field.value ?? ""}
                      onChange={(valor) => field.onChange(valor === "" ? null : valor)}
                    />
                  )}
                />
                {errors.data_fim && (
                  <p className="text-sm text-destructive">
                    {errors.data_fim.message}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor="essencial">Essencial</Label>
                <p className="text-xs text-ink-muted-text">
                  Entra no cálculo da reserva mínima em Investimentos.
                </p>
              </div>
              <Controller
                control={control}
                name="essencial"
                render={({ field }) => (
                  <Switch
                    id="essencial"
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="ativo">Ativa</Label>
              <Controller
                control={control}
                name="ativo"
                render={({ field }) => (
                  <Switch
                    id="ativo"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>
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

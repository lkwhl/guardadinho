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
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useCategorias } from "@/hooks/use-categorias";
import { useAtualizarDivida, useCriarDivida } from "@/hooks/use-dividas";
import type { DividaComStatus } from "@/lib/queries/dividas";
import { DividaInputSchema, type DividaInput } from "@/lib/schemas/divida.schema";

interface DividaFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  divida?: DividaComStatus | null;
}

const VALORES_PADRAO: DividaInput = {
  categoria_id: "",
  nome: "",
  valor_parcela: 0,
  quantidade_parcelas: 1,
  dia_vencimento: 1,
  data_inicio: "",
  ativo: true,
};

export function DividaFormDialog({ open, onOpenChange, divida }: DividaFormDialogProps) {
  const { data: categorias } = useCategorias();
  const criar = useCriarDivida();
  const atualizar = useAtualizarDivida();
  const isEditing = !!divida;
  const isPending = criar.isPending || atualizar.isPending;

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DividaInput>({
    resolver: zodResolver(DividaInputSchema),
    defaultValues: VALORES_PADRAO,
  });

  useEffect(() => {
    if (open) {
      reset(
        divida
          ? {
              categoria_id: divida.categoria_id,
              nome: divida.nome,
              valor_parcela: divida.valor_parcela,
              quantidade_parcelas: divida.quantidade_parcelas,
              dia_vencimento: divida.dia_vencimento,
              data_inicio: divida.data_inicio,
              ativo: divida.ativo,
            }
          : VALORES_PADRAO
      );
    }
  }, [open, divida, reset]);

  function onSubmit(data: DividaInput) {
    const onSuccess = () => {
      toast.success(isEditing ? "Dívida atualizada" : "Dívida cadastrada");
      onOpenChange(false);
    };
    const onError = (error: Error) => toast.error(error.message);

    if (isEditing && divida) {
      atualizar.mutate({ id: divida.id, input: data }, { onSuccess, onError });
    } else {
      criar.mutate(data, { onSuccess, onError });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogHeader>
            <DialogTitle>{isEditing ? "Editar dívida" : "Nova dívida"}</DialogTitle>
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
              <Select
                id="categoria_id"
                aria-invalid={!!errors.categoria_id}
                {...register("categoria_id")}
              >
                <option value="">Selecione</option>
                {categorias?.map((categoria) => (
                  <option key={categoria.id} value={categoria.id}>
                    {categoria.nome}
                  </option>
                ))}
              </Select>
              {errors.categoria_id && (
                <p className="text-sm text-destructive">{errors.categoria_id.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="valor_parcela">Valor da parcela</Label>
                <Controller
                  control={control}
                  name="valor_parcela"
                  render={({ field }) => (
                    <CurrencyInput
                      id="valor_parcela"
                      aria-invalid={!!errors.valor_parcela}
                      value={field.value}
                      onChange={(value) => field.onChange(value ?? 0)}
                    />
                  )}
                />
                {errors.valor_parcela && (
                  <p className="text-sm text-destructive">
                    {errors.valor_parcela.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantidade_parcelas">Quantidade de parcelas</Label>
                <Input
                  id="quantidade_parcelas"
                  type="number"
                  min={1}
                  aria-invalid={!!errors.quantidade_parcelas}
                  {...register("quantidade_parcelas", { valueAsNumber: true })}
                />
                {errors.quantidade_parcelas && (
                  <p className="text-sm text-destructive">
                    {errors.quantidade_parcelas.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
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

              <div className="space-y-2">
                <Label htmlFor="data_inicio">Início (1ª parcela)</Label>
                <Input
                  id="data_inicio"
                  type="date"
                  aria-invalid={!!errors.data_inicio}
                  {...register("data_inicio")}
                />
                {errors.data_inicio && (
                  <p className="text-sm text-destructive">
                    {errors.data_inicio.message}
                  </p>
                )}
              </div>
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

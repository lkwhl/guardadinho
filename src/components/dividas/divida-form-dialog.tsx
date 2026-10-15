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
import { Switch } from "@/components/ui/switch";
import { useCategorias } from "@/hooks/use-categorias";
import { useAtualizarDivida, useCriarDivida } from "@/hooks/use-dividas";
import type { DividaComStatus } from "@/lib/queries/dividas";
import { SUBTIPO_LABEL } from "@/lib/schemas/categoria.schema";
import {
  DividaEdicaoInputSchema,
  DividaInputSchema,
  type DividaEdicaoInput,
} from "@/lib/schemas/divida.schema";

interface DividaFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  divida?: DividaComStatus | null;
}

const VALORES_PADRAO: DividaEdicaoInput = {
  categoria_id: "",
  nome: "",
  valor_parcela: 0,
  quantidade_parcelas: 1,
  dia_vencimento: 1,
  data_inicio: "",
  ativo: true,
  essencial: false,
  parcelas_pagas: 0,
};

export function DividaFormDialog({ open, onOpenChange, divida }: DividaFormDialogProps) {
  const criar = useCriarDivida();
  const atualizar = useAtualizarDivida();
  const isEditing = !!divida;
  const isPending = criar.isPending || atualizar.isPending;
  const { data: categorias } = useCategorias();
  // RF18 (spec 032): parcelas só são editáveis em dívida ativa e em aberto.
  const parcelasEditaveis = !divida || (divida.ativo && !divida.quitada);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<DividaEdicaoInput>({
    resolver: zodResolver(DividaEdicaoInputSchema),
    defaultValues: VALORES_PADRAO,
  });

  const categoriaSelecionada = categorias?.find(
    (categoria) => categoria.id === watch("categoria_id")
  );
  // Alterar pagas/total recalcula o cronograma, inclusive o início (RF19).
  const parcelasAlteradas =
    !!divida &&
    (watch("parcelas_pagas") !== divida.parcelas_pagas ||
      watch("quantidade_parcelas") !== divida.quantidade_parcelas);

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
              essencial: divida.essencial,
              parcelas_pagas: divida.parcelas_pagas,
            }
          : VALORES_PADRAO
      );
    }
  }, [open, divida, reset]);

  function onSubmit(data: DividaEdicaoInput) {
    const onSuccess = () => {
      toast.success(isEditing ? "Dívida atualizada" : "Dívida cadastrada");
      onOpenChange(false);
    };
    const onError = (error: Error) => toast.error(error.message);

    if (isEditing && divida) {
      atualizar.mutate({ id: divida.id, input: data }, { onSuccess, onError });
    } else {
      // Criação não tem parcelas pagas (a dívida nasce 0/N): o schema de
      // criação descarta o campo extra.
      criar.mutate(DividaInputSchema.parse(data), { onSuccess, onError });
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
              <Controller
                control={control}
                name="categoria_id"
                render={({ field }) => (
                  <CategoriaSelect
                    id="categoria_id"
                    tipo="despesa"
                    aria-invalid={!!errors.categoria_id}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              {categoriaSelecionada && (
                <p className="text-sm text-ink-muted-text">
                  Subtipo: {SUBTIPO_LABEL[categoriaSelecionada.subtipo]}
                </p>
              )}
              {errors.categoria_id && (
                <p className="text-sm text-destructive">{errors.categoria_id.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 min-[980px]:grid-cols-2">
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

              {!isEditing && (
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
              )}
            </div>

            {isEditing && (
              <div className="space-y-2">
                <Label htmlFor="parcelas_pagas">Parcelas pagas / total</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="parcelas_pagas"
                    type="number"
                    min={0}
                    aria-label="Parcelas pagas"
                    readOnly={!parcelasEditaveis}
                    className="read-only:opacity-60"
                    aria-invalid={!!errors.parcelas_pagas}
                    {...register("parcelas_pagas", { valueAsNumber: true })}
                  />
                  <span className="text-ink-muted-text">/</span>
                  <Input
                    id="quantidade_parcelas"
                    type="number"
                    min={1}
                    aria-label="Total de parcelas"
                    readOnly={!parcelasEditaveis}
                    className="read-only:opacity-60"
                    aria-invalid={!!errors.quantidade_parcelas}
                    {...register("quantidade_parcelas", { valueAsNumber: true })}
                  />
                </div>
                <p className="text-sm text-ink-muted-text">
                  {parcelasEditaveis
                    ? "Inclui parcelas pagas antes ou fora do app. Ao alterar, as parcelas futuras são recalculadas."
                    : "Parcelas só podem ser editadas em dívidas ativas e em aberto."}
                </p>
                {errors.parcelas_pagas && (
                  <p className="text-sm text-destructive">
                    {errors.parcelas_pagas.message}
                  </p>
                )}
                {errors.quantidade_parcelas && (
                  <p className="text-sm text-destructive">
                    {errors.quantidade_parcelas.message}
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 min-[980px]:grid-cols-2">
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
                <Controller
                  control={control}
                  name="data_inicio"
                  render={({ field }) => (
                    <DateInput
                      id="data_inicio"
                      readOnly={parcelasAlteradas}
                      aria-invalid={!!errors.data_inicio}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
                {parcelasAlteradas && (
                  <p className="text-sm text-ink-muted-text">
                    Recalculado a partir das parcelas restantes.
                  </p>
                )}
                {errors.data_inicio && (
                  <p className="text-sm text-destructive">
                    {errors.data_inicio.message}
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

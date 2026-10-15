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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  useAtualizarFonteRenda,
  useCriarFonteRenda,
} from "@/hooks/use-fontes-renda";
import {
  IncomeSourceInputSchema,
  type IncomeSource,
  type IncomeSourceInput,
} from "@/lib/schemas/fonte-renda.schema";

const TIPO_LABEL: Record<IncomeSourceInput["tipo"], string> = {
  nota_fiscal: "PJ (ME)",
  mei: "MEI",
  clt: "CLT",
  outro: "Outros",
};

interface FonteRendaFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fonteRenda?: IncomeSource | null;
}

const VALORES_PADRAO: IncomeSourceInput = {
  nome: "",
  categoria_id: "",
  tipo: "nota_fiscal",
  tipo_valor: "fixo",
  valor_bruto: null,
  valor_liquido: null,
  dia_recebimento: 1,
  ativo: true,
};

export function FonteRendaFormDialog({
  open,
  onOpenChange,
  fonteRenda,
}: FonteRendaFormDialogProps) {
  const criar = useCriarFonteRenda();
  const atualizar = useAtualizarFonteRenda();
  const isEditing = !!fonteRenda;
  const isPending = criar.isPending || atualizar.isPending;

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<IncomeSourceInput>({
    resolver: zodResolver(IncomeSourceInputSchema),
    defaultValues: VALORES_PADRAO,
  });

  const tipo = watch("tipo");
  const tipoValor = watch("tipo_valor");
  const permiteVariavel = tipo === "nota_fiscal" || tipo === "mei";
  const mostrarValorBruto = tipo === "nota_fiscal" && tipoValor === "fixo";
  const mostrarValorLiquido = tipo !== "nota_fiscal" && tipoValor === "fixo";

  useEffect(() => {
    if (open) {
      reset(
        fonteRenda
          ? {
              nome: fonteRenda.nome,
              categoria_id: fonteRenda.categoria_id,
              tipo: fonteRenda.tipo,
              tipo_valor: fonteRenda.tipo_valor,
              valor_bruto: fonteRenda.valor_bruto,
              valor_liquido: fonteRenda.valor_liquido,
              dia_recebimento: fonteRenda.dia_recebimento,
              ativo: fonteRenda.ativo,
            }
          : VALORES_PADRAO
      );
    }
  }, [open, fonteRenda, reset]);

  useEffect(() => {
    if (!permiteVariavel && tipoValor === "variavel") {
      setValue("tipo_valor", "fixo");
    }
  }, [permiteVariavel, tipoValor, setValue]);

  useEffect(() => {
    if (!mostrarValorBruto) setValue("valor_bruto", null);
  }, [mostrarValorBruto, setValue]);

  useEffect(() => {
    if (!mostrarValorLiquido) setValue("valor_liquido", null);
  }, [mostrarValorLiquido, setValue]);

  function onSubmit(data: IncomeSourceInput) {
    const onSuccess = () => {
      toast.success(isEditing ? "Fonte de renda atualizada" : "Fonte de renda criada");
      onOpenChange(false);
    };
    const onError = (error: Error) => toast.error(error.message);

    if (isEditing && fonteRenda) {
      atualizar.mutate(
        { id: fonteRenda.id, input: data },
        { onSuccess, onError }
      );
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
              {isEditing ? "Editar fonte de renda" : "Nova fonte de renda"}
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
                    tipo="receita"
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
                <Label htmlFor="tipo">Tipo</Label>
                <Select id="tipo" aria-invalid={!!errors.tipo} {...register("tipo")}>
                  {Object.entries(TIPO_LABEL).map(([valor, label]) => (
                    <option key={valor} value={valor}>
                      {label}
                    </option>
                  ))}
                </Select>
                {errors.tipo && (
                  <p className="text-sm text-destructive">{errors.tipo.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="tipo_valor">Valor</Label>
                <Select
                  id="tipo_valor"
                  aria-invalid={!!errors.tipo_valor}
                  disabled={!permiteVariavel}
                  {...register("tipo_valor")}
                >
                  <option value="fixo">Fixo</option>
                  {permiteVariavel && <option value="variavel">Variável</option>}
                </Select>
                {errors.tipo_valor && (
                  <p className="text-sm text-destructive">
                    {errors.tipo_valor.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 min-[980px]:grid-cols-2">
              {mostrarValorBruto && (
                <div className="space-y-2">
                  <Label htmlFor="valor_bruto">Valor total da nota</Label>
                  <Controller
                    control={control}
                    name="valor_bruto"
                    render={({ field }) => (
                      <CurrencyInput
                        id="valor_bruto"
                        aria-invalid={!!errors.valor_bruto}
                        value={field.value}
                        onChange={field.onChange}
                      />
                    )}
                  />
                  {errors.valor_bruto && (
                    <p className="text-sm text-destructive">
                      {errors.valor_bruto.message}
                    </p>
                  )}
                </div>
              )}

              {mostrarValorLiquido && (
                <div className="space-y-2">
                  <Label htmlFor="valor_liquido">Valor líquido</Label>
                  <Controller
                    control={control}
                    name="valor_liquido"
                    render={({ field }) => (
                      <CurrencyInput
                        id="valor_liquido"
                        aria-invalid={!!errors.valor_liquido}
                        value={field.value}
                        onChange={field.onChange}
                      />
                    )}
                  />
                  {errors.valor_liquido && (
                    <p className="text-sm text-destructive">
                      {errors.valor_liquido.message}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="dia_recebimento">Dia do recebimento</Label>
                <Input
                  id="dia_recebimento"
                  type="number"
                  min={1}
                  max={31}
                  aria-invalid={!!errors.dia_recebimento}
                  {...register("dia_recebimento", { valueAsNumber: true })}
                />
                {errors.dia_recebimento && (
                  <p className="text-sm text-destructive">
                    {errors.dia_recebimento.message}
                  </p>
                )}
              </div>
            </div>

            {tipoValor === "variavel" && (
              <p className="text-sm text-ink-muted-text">
                O valor será estimado pela média das últimas transações
                reais recebidas desta fonte, quando a projeção existir.
              </p>
            )}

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

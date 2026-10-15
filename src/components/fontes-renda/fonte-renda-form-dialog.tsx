"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { CategoriaSelect } from "@/components/categorias/categoria-select";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { Campo, ErroCampo, Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SheetFormulario } from "@/components/ui/sheet-formulario";
import { LinhaSwitch } from "@/components/ui/switch";
import {
  useAtualizarFonteRenda,
  useCriarFonteRenda,
} from "@/hooks/use-fontes-renda";
import {
  IncomeSourceInputSchema,
  type IncomeSource,
  type IncomeSourceInput,
} from "@/lib/schemas/fonte-renda.schema";

export const TIPO_FONTE_LABEL: Record<IncomeSourceInput["tipo"], string> = {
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

const CLASSE_DICA = "text-[13px] leading-[18px] text-text-3";

/** Formulário de fonte de renda em sheet de tela cheia (spec 038, RF52). */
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
    setValue,
    formState: { errors },
  } = useForm<IncomeSourceInput>({
    resolver: zodResolver(IncomeSourceInputSchema),
    defaultValues: VALORES_PADRAO,
  });

  const tipo = useWatch({ control, name: "tipo" });
  const tipoValor = useWatch({ control, name: "tipo_valor" });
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
      atualizar.mutate({ id: fonteRenda.id, input: data }, { onSuccess, onError });
    } else {
      criar.mutate(data, { onSuccess, onError });
    }
  }

  return (
    <SheetFormulario
      open={open}
      onOpenChange={onOpenChange}
      titulo={isEditing ? "Editar fonte" : "Nova fonte de renda"}
      onSubmit={handleSubmit(onSubmit)}
      salvando={isPending}
    >
      <Campo>
        <Label htmlFor="nome">Nome</Label>
        <Input id="nome" aria-invalid={!!errors.nome} {...register("nome")} />
        <ErroCampo>{errors.nome?.message}</ErroCampo>
      </Campo>

      <Campo>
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
        <ErroCampo>{errors.categoria_id?.message}</ErroCampo>
      </Campo>

      <Campo>
        <Label htmlFor="tipo">Tipo</Label>
        <Select id="tipo" aria-invalid={!!errors.tipo} {...register("tipo")}>
          {Object.entries(TIPO_FONTE_LABEL).map(([valor, label]) => (
            <option key={valor} value={valor}>
              {label}
            </option>
          ))}
        </Select>
        <ErroCampo>{errors.tipo?.message}</ErroCampo>
      </Campo>

      <Campo>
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
        <ErroCampo>{errors.tipo_valor?.message}</ErroCampo>
      </Campo>

      {mostrarValorBruto && (
        <Campo>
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
          <ErroCampo>{errors.valor_bruto?.message}</ErroCampo>
        </Campo>
      )}

      {mostrarValorLiquido && (
        <Campo>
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
          <ErroCampo>{errors.valor_liquido?.message}</ErroCampo>
        </Campo>
      )}

      {tipoValor === "variavel" && (
        <p className={CLASSE_DICA}>
          O valor será estimado pela média das últimas transações reais recebidas desta fonte,
          quando a projeção existir.
        </p>
      )}

      <Campo>
        <Label htmlFor="dia_recebimento">Dia do recebimento</Label>
        <Input
          id="dia_recebimento"
          type="number"
          inputMode="numeric"
          min={1}
          max={31}
          aria-invalid={!!errors.dia_recebimento}
          {...register("dia_recebimento", { valueAsNumber: true })}
        />
        <ErroCampo>{errors.dia_recebimento?.message}</ErroCampo>
      </Campo>

      <Controller
        control={control}
        name="ativo"
        render={({ field }) => (
          <LinhaSwitch
            titulo="Ativa"
            descricao="Pausadas ficam no Arquivo"
            checked={field.value}
            onCheckedChange={field.onChange}
          />
        )}
      />
    </SheetFormulario>
  );
}

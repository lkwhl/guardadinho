"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { CategoriaSelect } from "@/components/categorias/categoria-select";
import { CurrencyInput } from "@/components/ui/currency-input";
import { DateInput } from "@/components/ui/date-input";
import { Input } from "@/components/ui/input";
import { Campo, ErroCampo, Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SheetFormulario } from "@/components/ui/sheet-formulario";
import { LinhaSwitch } from "@/components/ui/switch";
import { useAtualizarRegra, useCriarRegra } from "@/hooks/use-regras";
import type { SubtipoCategoria } from "@/lib/schemas/categoria.schema";
import {
  RecurringRuleInputSchema,
  type RecurringRule,
  type RecurringRuleInput,
} from "@/lib/schemas/regra.schema";

export const FREQUENCIA_LABEL: Record<RecurringRuleInput["frequencia"], string> = {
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

const CLASSE_DICA = "text-[13px] leading-[18px] text-text-3";

/** Formulário de conta recorrente em sheet de tela cheia (spec 038, RF52). */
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
    formState: { errors },
  } = useForm<RecurringRuleInput>({
    resolver: zodResolver(RecurringRuleInputSchema),
    defaultValues: VALORES_PADRAO,
  });

  const tipoValor = useWatch({ control, name: "tipo_valor" });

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
      toast.success(isEditing ? "Conta atualizada" : "Conta criada");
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
    <SheetFormulario
      open={open}
      onOpenChange={onOpenChange}
      titulo={isEditing ? "Editar conta" : "Nova conta recorrente"}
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
              tipo="despesa"
              subtipo={subtipoCategoria}
              aria-invalid={!!errors.categoria_id}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <ErroCampo>{errors.categoria_id?.message}</ErroCampo>
      </Campo>

      <Campo>
        <Label htmlFor="tipo_valor">Tipo de valor</Label>
        <Select id="tipo_valor" aria-invalid={!!errors.tipo_valor} {...register("tipo_valor")}>
          <option value="fixo">Fixo</option>
          <option value="variavel">Variável</option>
        </Select>
        <ErroCampo>{errors.tipo_valor?.message}</ErroCampo>
      </Campo>

      {tipoValor === "fixo" && (
        <Campo>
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
          <ErroCampo>{errors.valor_fixo?.message}</ErroCampo>
        </Campo>
      )}

      {tipoValor === "variavel" && (
        <Campo>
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
          <p className={CLASSE_DICA}>
            Usado na projeção até existir um lançamento confirmado; depois vale a média dos
            últimos lançamentos.
          </p>
          <ErroCampo>{errors.valor_estimado?.message}</ErroCampo>
        </Campo>
      )}

      <Campo>
        <Label htmlFor="frequencia">Frequência</Label>
        <Select id="frequencia" aria-invalid={!!errors.frequencia} {...register("frequencia")}>
          {Object.entries(FREQUENCIA_LABEL).map(([valor, label]) => (
            <option key={valor} value={valor}>
              {label}
            </option>
          ))}
        </Select>
        <ErroCampo>{errors.frequencia?.message}</ErroCampo>
      </Campo>

      <Campo>
        <Label htmlFor="dia_vencimento">Dia do vencimento</Label>
        <Input
          id="dia_vencimento"
          type="number"
          inputMode="numeric"
          min={1}
          max={31}
          aria-invalid={!!errors.dia_vencimento}
          {...register("dia_vencimento", { valueAsNumber: true })}
        />
        <ErroCampo>{errors.dia_vencimento?.message}</ErroCampo>
      </Campo>

      <Campo>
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
        <ErroCampo>{errors.data_inicio?.message}</ErroCampo>
      </Campo>

      <Campo>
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
        <ErroCampo>{errors.data_fim?.message}</ErroCampo>
      </Campo>

      <Controller
        control={control}
        name="essencial"
        render={({ field }) => (
          <LinhaSwitch
            titulo="Essencial na reserva"
            descricao="Entra no cálculo da reserva mínima de 6 meses"
            checked={!!field.value}
            onCheckedChange={field.onChange}
          />
        )}
      />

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

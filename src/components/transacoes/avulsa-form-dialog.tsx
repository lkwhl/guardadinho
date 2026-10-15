"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { CategoriaSelect } from "@/components/categorias/categoria-select";
import { CurrencyInput } from "@/components/ui/currency-input";
import { DateInput } from "@/components/ui/date-input";
import { Input } from "@/components/ui/input";
import { Campo, ErroCampo, Label } from "@/components/ui/label";
import { SheetFormulario } from "@/components/ui/sheet-formulario";
import { useAtualizarAvulsa, useCriarAvulsa } from "@/hooks/use-transacoes";
import type { SubtipoCategoria } from "@/lib/schemas/categoria.schema";
import {
  AvulsaEdicaoInputSchema,
  DESCRICAO_MAX,
  type AvulsaEdicaoInput,
} from "@/lib/schemas/transacao.schema";
import { hojeSaoPaulo } from "@/lib/utils";

export interface AvulsaEmEdicao extends AvulsaEdicaoInput {
  id: string;
}

interface AvulsaFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  avulsa?: AvulsaEmEdicao | null;
  /** Restringe a categoria a um subtipo, validado também no servidor. */
  subtipoCategoria?: SubtipoCategoria;
  /** Cria já paga — aporte avulso (spec 037); a Casa cria a pagar (spec 036). */
  criarComoPaga?: boolean;
  tituloNova?: string;
  tituloEdicao?: string;
  mensagemSucesso?: string;
}

/**
 * Cadastro/edição de despesa avulsa (spec 036, RF09/RF12) em sheet de tela
 * cheia (spec 038, RF52). O lançamento rápido usa `SheetDespesa`; este
 * formulário fica para a edição de uma avulsa a pagar.
 */
export function AvulsaFormDialog({
  open,
  onOpenChange,
  avulsa,
  subtipoCategoria,
  criarComoPaga = false,
  tituloNova = "Nova despesa avulsa",
  tituloEdicao = "Editar despesa avulsa",
  mensagemSucesso = "Despesa salva",
}: AvulsaFormDialogProps) {
  const criar = useCriarAvulsa(subtipoCategoria);
  const atualizar = useAtualizarAvulsa(subtipoCategoria);
  const isEditing = !!avulsa;
  const isPending = criar.isPending || atualizar.isPending;

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AvulsaEdicaoInput>({
    resolver: zodResolver(AvulsaEdicaoInputSchema),
  });

  useEffect(() => {
    if (open) {
      reset(
        avulsa
          ? {
              categoria_id: avulsa.categoria_id,
              data: avulsa.data,
              valor: avulsa.valor,
              descricao: avulsa.descricao,
            }
          : {
              categoria_id: "",
              data: hojeSaoPaulo(),
              valor: undefined as unknown as number,
              descricao: null,
            }
      );
    }
  }, [open, avulsa, reset]);

  function onSubmit(data: AvulsaEdicaoInput) {
    const onSuccess = () => {
      toast.success(mensagemSucesso);
      onOpenChange(false);
    };
    const onError = (error: Error) => toast.error(error.message);

    if (isEditing && avulsa) {
      atualizar.mutate({ id: avulsa.id, input: data }, { onSuccess, onError });
    } else {
      criar.mutate({ ...data, pago: criarComoPaga }, { onSuccess, onError });
    }
  }

  return (
    <SheetFormulario
      open={open}
      onOpenChange={onOpenChange}
      titulo={isEditing ? tituloEdicao : tituloNova}
      onSubmit={handleSubmit(onSubmit)}
      salvando={isPending}
    >
      <Campo>
        <Label htmlFor="avulsa_valor">Valor</Label>
        <Controller
          control={control}
          name="valor"
          render={({ field }) => (
            <CurrencyInput
              id="avulsa_valor"
              aria-invalid={!!errors.valor}
              value={field.value ?? null}
              onChange={field.onChange}
            />
          )}
        />
        <ErroCampo>{errors.valor?.message}</ErroCampo>
      </Campo>

      <Campo>
        <Label htmlFor="avulsa_descricao">Descrição (opcional)</Label>
        <Input
          id="avulsa_descricao"
          maxLength={DESCRICAO_MAX}
          placeholder="Ex.: conserto da geladeira"
          aria-invalid={!!errors.descricao}
          {...register("descricao", {
            setValueAs: (valor: string | null) => (valor ? valor : null),
          })}
        />
        <ErroCampo>{errors.descricao?.message}</ErroCampo>
      </Campo>

      <Campo>
        <Label htmlFor="avulsa_categoria_id">Categoria</Label>
        <Controller
          control={control}
          name="categoria_id"
          render={({ field }) => (
            <CategoriaSelect
              id="avulsa_categoria_id"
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
        <Label htmlFor="avulsa_data">Data</Label>
        <Controller
          control={control}
          name="data"
          render={({ field }) => (
            <DateInput
              id="avulsa_data"
              aria-invalid={!!errors.data}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <ErroCampo>{errors.data?.message}</ErroCampo>
      </Campo>
    </SheetFormulario>
  );
}

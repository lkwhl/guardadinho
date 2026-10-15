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
import { SheetFormulario } from "@/components/ui/sheet-formulario";
import { LinhaSwitch } from "@/components/ui/switch";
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

const CLASSE_DICA = "text-[13px] leading-[18px] text-text-3";

/** Formulário de dívida em sheet de tela cheia (spec 038, RF52). */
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
    formState: { errors },
  } = useForm<DividaEdicaoInput>({
    resolver: zodResolver(DividaEdicaoInputSchema),
    defaultValues: VALORES_PADRAO,
  });

  const categoriaId = useWatch({ control, name: "categoria_id" });
  const parcelasPagas = useWatch({ control, name: "parcelas_pagas" });
  const quantidadeParcelas = useWatch({ control, name: "quantidade_parcelas" });

  const categoriaSelecionada = categorias?.find((categoria) => categoria.id === categoriaId);
  // Alterar pagas/total recalcula o cronograma, inclusive o início (RF19).
  const parcelasAlteradas =
    !!divida &&
    (parcelasPagas !== divida.parcelas_pagas ||
      quantidadeParcelas !== divida.quantidade_parcelas);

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
    <SheetFormulario
      open={open}
      onOpenChange={onOpenChange}
      titulo={isEditing ? "Editar dívida" : "Nova dívida"}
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
              aria-invalid={!!errors.categoria_id}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        {categoriaSelecionada && (
          <p className={CLASSE_DICA}>Subtipo: {SUBTIPO_LABEL[categoriaSelecionada.subtipo]}</p>
        )}
        <ErroCampo>{errors.categoria_id?.message}</ErroCampo>
      </Campo>

      <Campo>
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
        <ErroCampo>{errors.valor_parcela?.message}</ErroCampo>
      </Campo>

      {!isEditing && (
        <Campo>
          <Label htmlFor="quantidade_parcelas">Quantidade de parcelas</Label>
          <Input
            id="quantidade_parcelas"
            type="number"
            inputMode="numeric"
            min={1}
            aria-invalid={!!errors.quantidade_parcelas}
            {...register("quantidade_parcelas", { valueAsNumber: true })}
          />
          <ErroCampo>{errors.quantidade_parcelas?.message}</ErroCampo>
        </Campo>
      )}

      {isEditing && (
        <Campo>
          <Label htmlFor="parcelas_pagas">Parcelas pagas / total</Label>
          <div className="flex items-center gap-2">
            <Input
              id="parcelas_pagas"
              type="number"
              inputMode="numeric"
              min={0}
              aria-label="Parcelas pagas"
              readOnly={!parcelasEditaveis}
              className="read-only:opacity-60"
              aria-invalid={!!errors.parcelas_pagas}
              {...register("parcelas_pagas", { valueAsNumber: true })}
            />
            <span className="text-body-l text-text-3">/</span>
            <Input
              id="quantidade_parcelas"
              type="number"
              inputMode="numeric"
              min={1}
              aria-label="Total de parcelas"
              readOnly={!parcelasEditaveis}
              className="read-only:opacity-60"
              aria-invalid={!!errors.quantidade_parcelas}
              {...register("quantidade_parcelas", { valueAsNumber: true })}
            />
          </div>
          <p className={CLASSE_DICA}>
            {parcelasEditaveis
              ? "Inclui parcelas pagas antes ou fora do app. Ao alterar, as parcelas futuras são recalculadas."
              : "Parcelas só podem ser editadas em dívidas ativas e em aberto."}
          </p>
          <ErroCampo>{errors.parcelas_pagas?.message}</ErroCampo>
          <ErroCampo>{errors.quantidade_parcelas?.message}</ErroCampo>
        </Campo>
      )}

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
          <p className={CLASSE_DICA}>Recalculado a partir das parcelas restantes.</p>
        )}
        <ErroCampo>{errors.data_inicio?.message}</ErroCampo>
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

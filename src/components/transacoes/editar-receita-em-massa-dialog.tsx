"use client";

import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { CurrencyInput } from "@/components/ui/currency-input";
import { Campo, ErroCampo, Label } from "@/components/ui/label";
import { MonthInput } from "@/components/ui/month-input";
import { Select } from "@/components/ui/select";
import { SheetFormulario } from "@/components/ui/sheet-formulario";
import { useFontesRenda } from "@/hooks/use-fontes-renda";
import {
  useEditarReceitaEmMassa,
  usePreviewReceitaEmMassa,
} from "@/hooks/use-receita-em-massa";
import { mesAnoCurto } from "@/lib/formatacao";
import { mesAtualSaoPaulo } from "@/lib/utils";

const CENARIO_VALOR = "cenario";

interface EditarReceitaEmMassaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface FormValues {
  fonte: string;
  mes_inicio: string;
  mes_fim: string;
  valor: number | null;
  valor_liquido: number | null;
}

type Erros = Partial<Record<keyof FormValues, string>>;

const VALORES_PADRAO: FormValues = {
  fonte: "",
  mes_inicio: mesAtualSaoPaulo(),
  mes_fim: mesAtualSaoPaulo(),
  valor: null,
  valor_liquido: null,
};

/**
 * Editar receita em massa em sheet de tela cheia (spec 038, RF53): mesmos
 * campos, prévia de contagem e regras de envio da spec 016/018.
 */
export function EditarReceitaEmMassaDialog({
  open,
  onOpenChange,
}: EditarReceitaEmMassaDialogProps) {
  const { data: fontesRenda } = useFontesRenda();
  const editar = useEditarReceitaEmMassa();
  const [erro, setErro] = useState<string | null>(null);
  const [erros, setErros] = useState<Erros>({});

  const { control, register, handleSubmit, watch, reset } = useForm<FormValues>({
    defaultValues: VALORES_PADRAO,
  });

  useEffect(() => {
    if (open) {
      reset(VALORES_PADRAO);
      setErro(null);
      setErros({});
    }
  }, [open, reset]);

  const fonte = watch("fonte");
  const mesInicio = watch("mes_inicio");
  const mesFim = watch("mes_fim");

  const fonteSelecionada =
    fonte && fonte !== CENARIO_VALOR
      ? (fontesRenda?.find((f) => f.id === fonte) ?? null)
      : null;
  const exigeValorLiquido = fonte === CENARIO_VALOR || fonteSelecionada?.tipo !== "nota_fiscal";
  const ocultarValorBruto = !!fonteSelecionada && fonteSelecionada.tipo !== "nota_fiscal";

  const previewHabilitado = !!fonte && !!mesInicio && !!mesFim && mesFim >= mesInicio;
  const preview = usePreviewReceitaEmMassa(
    fonte === CENARIO_VALOR ? null : fonte || null,
    mesInicio,
    mesFim,
    previewHabilitado
  );

  /** Mesmas condições que antes habilitavam "Aplicar", agora como erro por campo. */
  function validar(data: FormValues): Erros {
    const resultado: Erros = {};
    if (!data.fonte) resultado.fonte = "Selecione a fonte de renda";
    if (!data.mes_inicio) resultado.mes_inicio = "Informe o mês inicial";
    if (!data.mes_fim) resultado.mes_fim = "Informe o mês final";
    else if (data.mes_inicio && data.mes_fim < data.mes_inicio) {
      resultado.mes_fim = "O mês final deve ser igual ou posterior ao mês inicial";
    }
    if (!ocultarValorBruto && !data.valor) resultado.valor = "Informe o novo valor total";
    if (exigeValorLiquido && !data.valor_liquido) {
      resultado.valor_liquido = "Informe o novo valor líquido";
    }
    return resultado;
  }

  function onSubmit(data: FormValues) {
    const novosErros = validar(data);
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    const valorFinal = ocultarValorBruto ? data.valor_liquido : data.valor;
    if (!data.fonte || valorFinal === null) return;
    setErro(null);

    editar.mutate(
      {
        income_source_id: data.fonte === CENARIO_VALOR ? null : data.fonte,
        mes_inicio: data.mes_inicio,
        mes_fim: data.mes_fim,
        valor: valorFinal,
        valor_liquido: exigeValorLiquido ? (data.valor_liquido ?? undefined) : undefined,
      },
      {
        onSuccess: (resultado) => {
          const n = resultado.transacoes_atualizadas;
          toast.success(`${n} ${n === 1 ? "receita atualizada" : "receitas atualizadas"}`);
          onOpenChange(false);
        },
        onError: (error) => {
          setErro(error.message);
          toast.error(error.message);
        },
      }
    );
  }

  const quantidadePrevia = preview.data?.quantidade ?? 0;

  return (
    <SheetFormulario
      open={open}
      onOpenChange={onOpenChange}
      titulo="Editar receita em massa"
      onSubmit={handleSubmit(onSubmit)}
      salvando={editar.isPending}
      rotuloSalvar="Aplicar"
    >
      <Campo>
        <Label htmlFor="fonte">Fonte de renda</Label>
        <Select id="fonte" aria-invalid={!!erros.fonte} {...register("fonte")}>
          <option value="">Selecione</option>
          <option value={CENARIO_VALOR}>Cenário (sem fonte)</option>
          {fontesRenda?.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nome}
            </option>
          ))}
        </Select>
        <ErroCampo>{erros.fonte}</ErroCampo>
      </Campo>

      <div className="grid grid-cols-2 gap-3">
        <Campo>
          <Label htmlFor="mes_inicio">Mês inicial</Label>
          <Controller
            control={control}
            name="mes_inicio"
            render={({ field }) => (
              <MonthInput
                id="mes_inicio"
                value={field.value}
                onChange={field.onChange}
                aria-invalid={!!erros.mes_inicio}
              />
            )}
          />
          <ErroCampo>{erros.mes_inicio}</ErroCampo>
        </Campo>
        <Campo>
          <Label htmlFor="mes_fim">Mês final</Label>
          <Controller
            control={control}
            name="mes_fim"
            render={({ field }) => (
              <MonthInput
                id="mes_fim"
                value={field.value}
                onChange={field.onChange}
                aria-invalid={!!erros.mes_fim}
              />
            )}
          />
          <ErroCampo>{erros.mes_fim}</ErroCampo>
        </Campo>
      </div>

      {!ocultarValorBruto && (
        <Campo>
          <Label htmlFor="valor">Novo valor total</Label>
          <Controller
            control={control}
            name="valor"
            render={({ field }) => (
              <CurrencyInput
                id="valor"
                value={field.value}
                onChange={field.onChange}
                aria-invalid={!!erros.valor}
              />
            )}
          />
          <ErroCampo>{erros.valor}</ErroCampo>
        </Campo>
      )}

      {exigeValorLiquido && (
        <Campo>
          <Label htmlFor="valor_liquido">Novo valor líquido</Label>
          <Controller
            control={control}
            name="valor_liquido"
            render={({ field }) => (
              <CurrencyInput
                id="valor_liquido"
                value={field.value}
                onChange={field.onChange}
                aria-invalid={!!erros.valor_liquido}
              />
            )}
          />
          <ErroCampo>{erros.valor_liquido}</ErroCampo>
        </Campo>
      )}

      {previewHabilitado && (
        <p
          aria-live="polite"
          className="rounded-[14px] bg-surface-brand-soft px-4 py-3 text-body-m text-text-1"
        >
          {preview.isLoading
            ? "Calculando receitas afetadas…"
            : `${quantidadePrevia} ${quantidadePrevia === 1 ? "receita" : "receitas"} de ${mesAnoCurto(mesInicio)} a ${mesAnoCurto(mesFim)} ${quantidadePrevia === 1 ? "será alterada" : "serão alteradas"}.`}
        </p>
      )}

      <ErroCampo>{erro}</ErroCampo>
    </SheetFormulario>
  );
}

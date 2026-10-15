"use client";

import { Archive, Pencil } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { FREQUENCIA_LABEL } from "@/components/regras/regra-form-dialog";
import { DESCRICAO_ORIGEM, type ValorRegra } from "@/components/regras/valor-regra";
import { ValorDestaque } from "@/components/ui/card";
import { SheetDetalhe } from "@/components/ui/sheet-detalhe";
import { LinhaSwitch } from "@/components/ui/switch";
import { useAcaoDesfazivel } from "@/hooks/use-acao-desfazivel";
import { useAtualizarRegra } from "@/hooks/use-regras";
import type { SubtipoCategoria } from "@/lib/schemas/categoria.schema";
import type { RecurringRule, RecurringRuleInput } from "@/lib/schemas/regra.schema";

/** Payload do PATCH com os campos atuais da regra (mesmo do toggle anterior). */
export function inputDaRegra(
  regra: RecurringRule,
  mudancas: Partial<RecurringRuleInput>
): RecurringRuleInput {
  return {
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
    ...mudancas,
  };
}

/**
 * Detalhe da conta recorrente (spec 038, RF42/RF45). O switch "Essencial na
 * reserva" grava na hora; pausar é desfazível. `subtipo` repassa a
 * validação de categoria da Casa (spec 036) ao PATCH.
 */
export function SheetDetalheRegra({
  regra,
  valor,
  nomeCategoria,
  open,
  onOpenChange,
  onEditar,
  subtipo,
}: {
  regra: RecurringRule | null;
  valor: ValorRegra | null;
  nomeCategoria: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEditar: (regra: RecurringRule) => void;
  subtipo?: SubtipoCategoria;
}) {
  const queryClient = useQueryClient();
  const agendar = useAcaoDesfazivel();
  const atualizar = useAtualizarRegra(subtipo);

  if (!regra || !valor) {
    return <SheetDetalhe open={false} onOpenChange={onOpenChange} titulo="" />;
  }

  const atual = regra;
  const variavel = atual.tipo_valor === "variavel";

  function alternarEssencial(essencial: boolean) {
    queryClient.setQueryData<RecurringRule[]>(["regras"], (lista) =>
      lista?.map((r) => (r.id === atual.id ? { ...r, essencial } : r))
    );
    atualizar.mutate(
      { id: atual.id, input: inputDaRegra(atual, { essencial }) },
      {
        onError: () => {
          void queryClient.invalidateQueries({ queryKey: ["regras"] });
          toast.error("Não deu para salvar. Tente de novo.");
        },
      }
    );
  }

  function pausar() {
    onOpenChange(false);
    agendar({
      mensagem: `${atual.nome} pausada`,
      chaves: [["regras"]],
      aplicar: (qc) =>
        qc.setQueryData<RecurringRule[]>(["regras"], (lista) =>
          lista?.map((r) => (r.id === atual.id ? { ...r, ativo: false } : r))
        ),
      executar: () =>
        atualizar.mutateAsync({ id: atual.id, input: inputDaRegra(atual, { ativo: false }) }),
      mensagemErro: "Não deu para pausar a conta. Tente de novo.",
    });
  }

  return (
    <SheetDetalhe
      open={open}
      onOpenChange={onOpenChange}
      titulo={atual.nome}
      valor={variavel ? undefined : (valor.valor ?? undefined)}
      subtitulo={variavel ? undefined : DESCRICAO_ORIGEM[valor.origem]}
      // Variável: "≈ R$ X" — o SheetDetalhe só desenha o valor exato.
      progresso={
        variavel ? (
          <div className="flex flex-col gap-1">
            {valor.valor !== null && (
              <div className="flex items-baseline gap-1.5">
                <span className="font-serif text-[28px] leading-10 font-semibold text-text-2">≈</span>
                <ValorDestaque valor={valor.valor} tamanho="xl" className="text-[34px] leading-10" />
              </div>
            )}
            <span className="text-body-m text-text-2">{DESCRICAO_ORIGEM[valor.origem]}</span>
          </div>
        ) : undefined
      }
      linhas={[
        { rotulo: "Vencimento", valor: `Todo dia ${atual.dia_vencimento}` },
        { rotulo: "Frequência", valor: FREQUENCIA_LABEL[atual.frequencia] },
        { rotulo: "Categoria", valor: nomeCategoria },
        { rotulo: "Tipo", valor: variavel ? "Variável" : "Fixo" },
      ]}
      extra={
        <LinhaSwitch
          titulo="Essencial na reserva"
          descricao="Entra no cálculo da reserva mínima de 6 meses"
          checked={atual.essencial}
          onCheckedChange={alternarEssencial}
          className="min-h-[60px] rounded-[14px] border border-border bg-surface-card px-3.5"
        />
      }
      acoes={[
        { icone: Pencil, titulo: "Editar conta", onClick: () => onEditar(atual) },
        ...(atual.ativo
          ? [{ icone: Archive, titulo: "Pausar e mover para o Arquivo", onClick: pausar }]
          : []),
      ]}
    />
  );
}

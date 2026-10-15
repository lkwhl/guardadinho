"use client";

import { Archive, Pencil } from "lucide-react";

import { TIPO_FONTE_LABEL } from "@/components/fontes-renda/fonte-renda-form-dialog";
import { Badge } from "@/components/ui/badge";
import { SheetDetalhe } from "@/components/ui/sheet-detalhe";
import { useAcaoDesfazivel } from "@/hooks/use-acao-desfazivel";
import { useAtualizarFonteRenda } from "@/hooks/use-fontes-renda";
import type { IncomeSource, IncomeSourceInput } from "@/lib/schemas/fonte-renda.schema";

/** Sigla do tile da fonte (spec 038, RF48). */
export const SIGLA_FONTE: Record<IncomeSource["tipo"], string> = {
  nota_fiscal: "PJ",
  mei: "MEI",
  clt: "CLT",
  outro: "Out",
};

/**
 * Valor informado da fonte, sem cálculo tributário (ADR-121/122 do PRD;
 * spec 038, ADR-009): total da nota no PJ, líquido nos demais. Variável sem
 * valor informado → `null` (estimado pela média na projeção).
 */
export function valorDaFonte(fonte: IncomeSource): number | null {
  return fonte.tipo === "nota_fiscal" ? fonte.valor_bruto : fonte.valor_liquido;
}

function inputDaFonte(fonte: IncomeSource, mudancas: Partial<IncomeSourceInput>): IncomeSourceInput {
  return {
    nome: fonte.nome,
    categoria_id: fonte.categoria_id,
    tipo: fonte.tipo,
    tipo_valor: fonte.tipo_valor,
    valor_bruto: fonte.valor_bruto,
    valor_liquido: fonte.valor_liquido,
    dia_recebimento: fonte.dia_recebimento,
    ativo: fonte.ativo,
    ...mudancas,
  };
}

/** Detalhe da fonte de renda (spec 038, RF43/RF45) — sem decomposição tributária. */
export function SheetDetalheFonte({
  fonte,
  nomeCategoria,
  open,
  onOpenChange,
  onEditar,
}: {
  fonte: IncomeSource | null;
  nomeCategoria: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEditar: (fonte: IncomeSource) => void;
}) {
  const agendar = useAcaoDesfazivel();
  const atualizar = useAtualizarFonteRenda();

  if (!fonte) {
    return <SheetDetalhe open={false} onOpenChange={onOpenChange} titulo="" />;
  }

  const atual = fonte;
  const valor = valorDaFonte(atual);
  const variavel = atual.tipo_valor === "variavel";

  function pausar() {
    onOpenChange(false);
    agendar({
      mensagem: `${atual.nome} pausada`,
      chaves: [["fontes-renda"]],
      aplicar: (qc) =>
        qc.setQueryData<IncomeSource[]>(["fontes-renda"], (lista) =>
          lista?.map((f) => (f.id === atual.id ? { ...f, ativo: false } : f))
        ),
      executar: () =>
        atualizar.mutateAsync({ id: atual.id, input: inputDaFonte(atual, { ativo: false }) }),
      mensagemErro: "Não deu para pausar a fonte. Tente de novo.",
    });
  }

  return (
    <SheetDetalhe
      open={open}
      onOpenChange={onOpenChange}
      titulo={atual.nome}
      valor={valor ?? undefined}
      subtitulo={
        valor === null
          ? "Estimado pela média dos últimos recebimentos"
          : atual.tipo === "nota_fiscal"
            ? "total da nota por mês"
            : "líquido por mês"
      }
      badge={<Badge tom="projetado">{TIPO_FONTE_LABEL[atual.tipo]}</Badge>}
      linhas={[
        { rotulo: "Tipo", valor: TIPO_FONTE_LABEL[atual.tipo] },
        { rotulo: "Recebimento", valor: `Todo dia ${atual.dia_recebimento}` },
        { rotulo: "Categoria", valor: nomeCategoria },
        { rotulo: "Tipo de valor", valor: variavel ? "Variável" : "Fixo" },
      ]}
      acoes={[
        { icone: Pencil, titulo: "Editar fonte", onClick: () => onEditar(atual) },
        ...(atual.ativo
          ? [{ icone: Archive, titulo: "Pausar e mover para o Arquivo", onClick: pausar }]
          : []),
      ]}
    />
  );
}

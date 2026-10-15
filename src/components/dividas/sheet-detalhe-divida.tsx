"use client";

import { Archive, HandCoins, Pencil } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { BarraProgresso } from "@/components/ui/progresso";
import { SheetDetalhe } from "@/components/ui/sheet-detalhe";
import { LinhaSwitch } from "@/components/ui/switch";
import { useAcaoDesfazivel } from "@/hooks/use-acao-desfazivel";
import { useAtualizarDivida } from "@/hooks/use-dividas";
import { formatarMoeda, mesAnoCompleto } from "@/lib/formatacao";
import type { DividaComStatus } from "@/lib/queries/dividas";
import type { DividaEdicaoInput } from "@/lib/schemas/divida.schema";

/**
 * Payload do PATCH com os campos atuais da dívida — mesmo do toggle da
 * tabela anterior: parcelas inalteradas, sem recálculo (spec 032).
 */
export function inputDaDivida(
  divida: DividaComStatus,
  mudancas: Partial<DividaEdicaoInput>
): DividaEdicaoInput {
  return {
    categoria_id: divida.categoria_id,
    nome: divida.nome,
    valor_parcela: divida.valor_parcela,
    quantidade_parcelas: divida.quantidade_parcelas,
    dia_vencimento: divida.dia_vencimento,
    data_inicio: divida.data_inicio,
    ativo: divida.ativo,
    parcelas_pagas: divida.parcelas_pagas,
    ...mudancas,
  };
}

/** Detalhe da dívida (spec 038, RF41/RF45). */
export function SheetDetalheDivida({
  divida,
  nomeCategoria,
  open,
  onOpenChange,
  onQuitar,
  onEditar,
}: {
  divida: DividaComStatus | null;
  nomeCategoria: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onQuitar: (divida: DividaComStatus) => void;
  onEditar: (divida: DividaComStatus) => void;
}) {
  const queryClient = useQueryClient();
  const agendar = useAcaoDesfazivel();
  const atualizar = useAtualizarDivida();

  if (!divida) {
    return <SheetDetalhe open={false} onOpenChange={onOpenChange} titulo="" />;
  }

  const atual = divida;

  // Grava na hora (switch não é ação desfazível do DS); reverte se falhar.
  function alternarEssencial(essencial: boolean) {
    queryClient.setQueryData<DividaComStatus[]>(["dividas"], (lista) =>
      lista?.map((d) => (d.id === atual.id ? { ...d, essencial } : d))
    );
    atualizar.mutate(
      { id: atual.id, input: inputDaDivida(atual, { essencial }) },
      {
        onError: () => {
          void queryClient.invalidateQueries({ queryKey: ["dividas"] });
          toast.error("Não deu para salvar. Tente de novo.");
        },
      }
    );
  }

  function pausar() {
    onOpenChange(false);
    agendar({
      mensagem: `${atual.nome} pausada`,
      chaves: [["dividas"]],
      aplicar: (qc) =>
        qc.setQueryData<DividaComStatus[]>(["dividas"], (lista) =>
          lista?.map((d) => (d.id === atual.id ? { ...d, ativo: false } : d))
        ),
      executar: () =>
        atualizar.mutateAsync({ id: atual.id, input: inputDaDivida(atual, { ativo: false }) }),
      mensagemErro: "Não deu para pausar a dívida. Tente de novo.",
    });
  }

  const podeQuitar = atual.ativo && !atual.quitada;

  return (
    <SheetDetalhe
      open={open}
      onOpenChange={onOpenChange}
      titulo={atual.nome}
      valor={atual.valor_parcela}
      sufixoValor="por mês"
      badge={atual.essencial ? <Badge tom="essencial">Essencial</Badge> : undefined}
      progresso={
        <div className="flex flex-col gap-1.5">
          <BarraProgresso
            valor={atual.parcelas_pagas}
            total={atual.quantidade_parcelas}
            rotulo="Parcelas pagas"
            className="h-2 flex-none rounded-[4px]"
          />
          <span className="valor text-body-m text-text-2">
            {atual.parcelas_pagas} de {atual.quantidade_parcelas} parcelas pagas
          </span>
        </div>
      }
      linhas={[
        { rotulo: "Restante", valor: formatarMoeda(atual.valor_restante), destaque: true },
        { rotulo: "Quitação prevista", valor: mesAnoCompleto(atual.data_quitacao_projetada) },
        {
          rotulo: "Valor total",
          valor: formatarMoeda(atual.quantidade_parcelas * atual.valor_parcela),
        },
        { rotulo: "Vencimento", valor: `Todo dia ${atual.dia_vencimento}` },
        { rotulo: "Categoria", valor: nomeCategoria },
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
        { icone: Pencil, titulo: "Editar dívida", onClick: () => onEditar(atual) },
        ...(atual.ativo
          ? [{ icone: Archive, titulo: "Pausar e mover para o Arquivo", onClick: pausar }]
          : []),
      ]}
      primario={
        podeQuitar
          ? { rotulo: "Quitar antecipadamente", icone: HandCoins, onClick: () => onQuitar(atual) }
          : undefined
      }
    />
  );
}

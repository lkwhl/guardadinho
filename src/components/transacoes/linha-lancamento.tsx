"use client";

import { CheckPagamento } from "@/components/ui/check-pagamento";
import { LinhaLista } from "@/components/ui/lista";
import { formatarMoeda } from "@/lib/formatacao";
import {
  estadoCheck,
  rotuloVencimento,
  sufixoLancamento,
  tomMetaLancamento,
  valorLancamento,
  type Lancamento,
} from "@/lib/lancamentos";
import { cn } from "@/lib/utils";

/**
 * Linha de lançamento do DS (spec 038, RF19/RF20): check à esquerda abre o
 * confirmar (pendente) ou o detalhe (pago); tocar a linha abre o detalhe.
 */
export function LinhaLancamento({
  lancamento,
  hoje,
  onConfirmar,
  onAbrir,
}: {
  lancamento: Lancamento;
  hoje: string;
  onConfirmar: (lancamento: Lancamento) => void;
  onAbrir: (lancamento: Lancamento) => void;
}) {
  const { transacao } = lancamento;
  const receita = transacao.tipo === "receita";
  const tom = tomMetaLancamento(transacao, hoje);

  return (
    <LinhaLista
      inicio={
        <CheckPagamento
          estado={estadoCheck(transacao, hoje)}
          nome={lancamento.nome}
          onClick={() => (transacao.pago ? onAbrir(lancamento) : onConfirmar(lancamento))}
        />
      }
      titulo={lancamento.nome}
      apagado={transacao.pago}
      meta={
        <>
          <span
            className={cn(
              tom === "negativo" && "font-medium text-negative",
              tom === "atencao" && "font-medium text-caution"
            )}
          >
            {rotuloVencimento(transacao, hoje)}
          </span>
          {" · "}
          {sufixoLancamento(lancamento)}
        </>
      }
      fim={
        <span
          className={cn(
            "valor shrink-0 text-body-l font-semibold",
            transacao.pago ? "text-text-2" : receita ? "text-positive" : "text-text-1"
          )}
        >
          {receita && "+ "}
          {formatarMoeda(valorLancamento(transacao))}
        </span>
      }
      onClick={() => onAbrir(lancamento)}
    />
  );
}

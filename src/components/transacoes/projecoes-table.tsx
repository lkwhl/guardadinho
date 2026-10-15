"use client";

import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CabecalhoGrupo, CartaoLista, LinhaLista } from "@/components/ui/lista";
import { diaMes, formatarMoeda, tituloMes } from "@/lib/formatacao";
import type { Transacao } from "@/lib/schemas/transacao.schema";
import { cn } from "@/lib/utils";

interface ListaProjecoesProps {
  projecoes: Transacao[];
  selecionadas: Set<string>;
  onAlternarSelecao: (id: string) => void;
  onAlternarGrupo: (ids: string[], selecionar: boolean) => void;
  nomeCategoria: (categoriaId: string) => string;
  nomeOrigem: (transacao: Transacao) => string;
}

/** Caixa de seleção com área de toque de 48px (RNF02). */
function CaixaSelecao({
  marcada,
  rotulo,
  onAlternar,
}: {
  marcada: boolean;
  rotulo: string;
  onAlternar: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={marcada}
      aria-label={rotulo}
      onClick={onAlternar}
      className="flex size-12 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-focus"
    >
      <span
        className={cn(
          "flex size-[22px] items-center justify-center rounded-[6px] border-2 transition-colors duration-[120ms]",
          marcada ? "border-action bg-action text-action-text" : "border-border-strong bg-surface-card"
        )}
      >
        {marcada && <Check className="size-4" strokeWidth={3} />}
      </span>
    </button>
  );
}

/**
 * Projeções futuras agrupadas por mês em linhas do DS (spec 038, RF53 —
 * substitui a tabela da spec 016/017): seleção à esquerda, nome/categoria
 * e valor à direita; cada grupo seleciona o mês inteiro.
 */
export function ListaProjecoes({
  projecoes,
  selecionadas,
  onAlternarSelecao,
  onAlternarGrupo,
  nomeCategoria,
  nomeOrigem,
}: ListaProjecoesProps) {
  const porMes = new Map<string, Transacao[]>();
  for (const transacao of [...projecoes].sort((a, b) => a.data.localeCompare(b.data))) {
    const lista = porMes.get(transacao.mes_referencia) ?? [];
    lista.push(transacao);
    porMes.set(transacao.mes_referencia, lista);
  }

  return (
    <>
      {[...porMes.entries()].map(([mes, transacoes]) => {
        const ids = transacoes.map((t) => t.id);
        const todasDoMes = ids.every((id) => selecionadas.has(id));
        return (
          <section key={mes} className="flex flex-col gap-2">
            <CabecalhoGrupo
              titulo={`${tituloMes(mes)} · ${transacoes.length}`}
              acao={
                <Button
                  variant="texto"
                  size="sm"
                  onClick={() => onAlternarGrupo(ids, !todasDoMes)}
                  aria-label={`${todasDoMes ? "Desmarcar" : "Selecionar"} as projeções de ${tituloMes(mes)}`}
                >
                  {todasDoMes ? "Desmarcar" : "Selecionar mês"}
                </Button>
              }
            />
            <CartaoLista>
              {transacoes.map((transacao) => {
                const receita = transacao.tipo === "receita";
                const nome = nomeOrigem(transacao);
                return (
                  <LinhaLista
                    key={transacao.id}
                    inicio={
                      <CaixaSelecao
                        marcada={selecionadas.has(transacao.id)}
                        rotulo={`Selecionar ${nome} de ${diaMes(transacao.data)}`}
                        onAlternar={() => onAlternarSelecao(transacao.id)}
                      />
                    }
                    titulo={nome}
                    meta={`${diaMes(transacao.data)} · ${receita ? "Receita" : "Despesa"} · ${nomeCategoria(transacao.categoria_id)}`}
                    fim={
                      <span
                        className={cn(
                          "valor shrink-0 text-body-l font-semibold",
                          receita ? "text-positive" : "text-text-1"
                        )}
                      >
                        {receita && "+ "}
                        {formatarMoeda(transacao.valor)}
                      </span>
                    }
                    onClick={() => onAlternarSelecao(transacao.id)}
                  />
                );
              })}
            </CartaoLista>
          </section>
        );
      })}
    </>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

import { ProjecoesTable } from "@/components/transacoes/projecoes-table";
import { Button } from "@/components/ui/button";
import { useCategorias } from "@/hooks/use-categorias";
import { useDividas } from "@/hooks/use-dividas";
import { useFontesRenda } from "@/hooks/use-fontes-renda";
import { useRegras } from "@/hooks/use-regras";
import {
  useExcluirProjecoesEmMassa,
  useProjecoesElegiveis,
} from "@/hooks/use-transacoes";
import type { Transacao } from "@/lib/schemas/transacao.schema";

/** Página dedicada de gerenciamento de projeções (RF01, spec 017), acessível
 * só pelo botão na tela de Transações — reaproveita integralmente o
 * comportamento de dados da spec 016 (RF06 desta spec). */
export default function GerenciarProjecoesPage() {
  const { data: projecoes, isLoading, isError } = useProjecoesElegiveis(true);
  const { data: categorias } = useCategorias();
  const { data: regras } = useRegras();
  const { data: dividas } = useDividas();
  const { data: fontesRenda } = useFontesRenda();
  const excluir = useExcluirProjecoesEmMassa();

  const [selecionadas, setSelecionadas] = useState<Set<string>>(new Set());

  const nomeCategoriaPorId = useMemo(
    () => new Map(categorias?.map((c) => [c.id, c.nome])),
    [categorias]
  );
  const nomeRegraPorId = useMemo(
    () => new Map(regras?.map((r) => [r.id, r.nome])),
    [regras]
  );
  const nomeDividaPorId = useMemo(
    () => new Map(dividas?.map((d) => [d.id, d.nome])),
    [dividas]
  );
  const nomeFontePorId = useMemo(
    () => new Map(fontesRenda?.map((f) => [f.id, f.nome])),
    [fontesRenda]
  );

  function nomeCategoria(categoriaId: string): string {
    return nomeCategoriaPorId.get(categoriaId) ?? "—";
  }

  function nomeOrigem(transacao: Transacao): string {
    if (transacao.recurring_rule_id) {
      return nomeRegraPorId.get(transacao.recurring_rule_id) ?? "—";
    }
    if (transacao.divida_id) {
      return nomeDividaPorId.get(transacao.divida_id) ?? "—";
    }
    if (transacao.income_source_id) {
      return nomeFontePorId.get(transacao.income_source_id) ?? "—";
    }
    return "Cenário";
  }

  function alternarSelecao(id: string) {
    setSelecionadas((atual) => {
      const proximo = new Set(atual);
      if (proximo.has(id)) {
        proximo.delete(id);
      } else {
        proximo.add(id);
      }
      return proximo;
    });
  }

  const todasSelecionadas =
    !!projecoes && projecoes.length > 0 && selecionadas.size === projecoes.length;

  function alternarSelecionarTodas() {
    if (!projecoes) return;
    setSelecionadas(
      todasSelecionadas ? new Set() : new Set(projecoes.map((p) => p.id))
    );
  }

  function handleExcluir() {
    const quantidade = selecionadas.size;
    if (quantidade === 0) return;

    if (
      !window.confirm(
        `Excluir ${quantidade} transação(ões) selecionada(s)? Esta ação não pode ser desfeita.`
      )
    ) {
      return;
    }

    excluir.mutate(Array.from(selecionadas), {
      onSuccess: (resultado) => {
        toast.success(`${resultado.excluidas} transação(ões) excluída(s)`);
        setSelecionadas(new Set());
      },
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div>
        <Link
          href="/transacoes"
          className="mb-2 inline-flex items-center gap-1.5 text-sm text-ink-muted-text hover:text-ink"
        >
          <ArrowLeft className="size-4" />
          Voltar para Transações
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-serif text-[26px] font-semibold text-ink">
            Gerenciar projeções
          </h1>
          <Button
            type="button"
            className="bg-destructive text-primary-foreground hover:bg-destructive/90"
            disabled={selecionadas.size === 0 || excluir.isPending}
            onClick={handleExcluir}
          >
            {excluir.isPending
              ? "Excluindo..."
              : `Excluir selecionadas (${selecionadas.size})`}
          </Button>
        </div>
      </div>

      {isLoading && (
        <p className="text-sm text-ink-muted-text">Carregando projeções...</p>
      )}

      {isError && (
        <p className="text-sm text-destructive">
          Não foi possível carregar as projeções. Tente novamente.
        </p>
      )}

      {projecoes && projecoes.length === 0 && (
        <p className="text-sm text-ink-muted-text">
          Nenhuma projeção futura para gerenciar.
        </p>
      )}

      {projecoes && projecoes.length > 0 && (
        <ProjecoesTable
          projecoes={projecoes}
          selecionadas={selecionadas}
          todasSelecionadas={todasSelecionadas}
          onAlternarSelecao={alternarSelecao}
          onAlternarSelecionarTodas={alternarSelecionarTodas}
          nomeCategoria={nomeCategoria}
          nomeOrigem={nomeOrigem}
        />
      )}
    </div>
  );
}

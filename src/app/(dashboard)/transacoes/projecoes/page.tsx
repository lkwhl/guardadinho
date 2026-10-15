"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarX2, Trash2 } from "lucide-react";

import { ListaProjecoes } from "@/components/transacoes/projecoes-table";
import { AppBar, BotaoIcone } from "@/components/ui/app-bar";
import { Button } from "@/components/ui/button";
import { Chip, FaixaChips } from "@/components/ui/chip";
import { BannerOffline, EsqueletoLista, EstadoErro, EstadoVazio } from "@/components/ui/estados";
import { Sheet, SheetCabecalho, SheetCorpo, SheetRodape } from "@/components/ui/sheet";
import { useAcaoDesfazivel } from "@/hooks/use-acao-desfazivel";
import { useCategorias } from "@/hooks/use-categorias";
import { useDividas } from "@/hooks/use-dividas";
import { useFontesRenda } from "@/hooks/use-fontes-renda";
import { useRegras } from "@/hooks/use-regras";
import {
  transacoesKeys,
  useExcluirProjecoesEmMassa,
  useProjecoesElegiveis,
} from "@/hooks/use-transacoes";
import type { Transacao } from "@/lib/schemas/transacao.schema";

type Filtro = "todas" | "despesa" | "receita";

function rotuloQuantidade(n: number) {
  return `${n} ${n === 1 ? "projeção" : "projeções"}`;
}

/**
 * Gerenciar projeções (spec 038, RF53; specs 016/017): lista por mês com
 * seleção e exclusão em lote desfazível (RF24–RF26), confirmada em sheet
 * (RF29).
 */
export default function GerenciarProjecoesPage() {
  const router = useRouter();
  const { data: projecoes, isLoading, isError, refetch, dataUpdatedAt } =
    useProjecoesElegiveis(true);
  const { data: categorias } = useCategorias();
  const { data: regras } = useRegras();
  const { data: dividas } = useDividas();
  const { data: fontesRenda } = useFontesRenda();
  const excluir = useExcluirProjecoesEmMassa();
  const agendar = useAcaoDesfazivel();

  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [selecionadas, setSelecionadas] = useState<Set<string>>(new Set());
  const [confirmando, setConfirmando] = useState(false);

  const nomeCategoriaPorId = useMemo(
    () => new Map(categorias?.map((c) => [c.id, c.nome])),
    [categorias]
  );
  const nomeRegraPorId = useMemo(() => new Map(regras?.map((r) => [r.id, r.nome])), [regras]);
  const nomeDividaPorId = useMemo(() => new Map(dividas?.map((d) => [d.id, d.nome])), [dividas]);
  const nomeFontePorId = useMemo(
    () => new Map(fontesRenda?.map((f) => [f.id, f.nome])),
    [fontesRenda]
  );

  function nomeCategoria(categoriaId: string): string {
    return nomeCategoriaPorId.get(categoriaId) ?? "Sem categoria";
  }

  function nomeOrigem(transacao: Transacao): string {
    if (transacao.recurring_rule_id) {
      return nomeRegraPorId.get(transacao.recurring_rule_id) ?? "Conta recorrente";
    }
    if (transacao.divida_id) return nomeDividaPorId.get(transacao.divida_id) ?? "Dívida";
    if (transacao.income_source_id) {
      return nomeFontePorId.get(transacao.income_source_id) ?? "Fonte de renda";
    }
    return "Cenário";
  }

  const visiveis = (projecoes ?? []).filter((p) => filtro === "todas" || p.tipo === filtro);
  const contagem = (tipo: Transacao["tipo"]) =>
    (projecoes ?? []).filter((p) => p.tipo === tipo).length;
  const todasSelecionadas =
    visiveis.length > 0 && visiveis.every((p) => selecionadas.has(p.id));

  function trocarFiltro(proximo: Filtro) {
    setFiltro(proximo);
    // Evita excluir itens que o filtro escondeu.
    setSelecionadas(new Set());
  }

  function alternarSelecao(id: string) {
    setSelecionadas((atual) => {
      const proximo = new Set(atual);
      if (proximo.has(id)) proximo.delete(id);
      else proximo.add(id);
      return proximo;
    });
  }

  function alternarGrupo(ids: string[], selecionar: boolean) {
    setSelecionadas((atual) => {
      const proximo = new Set(atual);
      for (const id of ids) {
        if (selecionar) proximo.add(id);
        else proximo.delete(id);
      }
      return proximo;
    });
  }

  function alternarTodas() {
    setSelecionadas(todasSelecionadas ? new Set() : new Set(visiveis.map((p) => p.id)));
  }

  function confirmarExclusao() {
    const ids = [...selecionadas];
    if (ids.length === 0) return;
    setConfirmando(false);
    setSelecionadas(new Set());

    const removidas = new Set(ids);
    agendar({
      mensagem: `${rotuloQuantidade(ids.length)} ${ids.length === 1 ? "excluída" : "excluídas"}`,
      chaves: [transacoesKeys.projecoes],
      aplicar: (queryClient) =>
        queryClient.setQueryData<Transacao[]>(transacoesKeys.projecoes, (lista) =>
          lista?.filter((t) => !removidas.has(t.id))
        ),
      executar: () => excluir.mutateAsync(ids),
      mensagemErro: "Não deu para excluir as projeções. Tente de novo.",
    });
  }

  const quantidade = selecionadas.size;

  return (
    <div className="flex flex-1 flex-col">
      <AppBar
        titulo="Gerenciar projeções"
        inicio={
          <BotaoIcone rotulo="Voltar para Transações" onClick={() => router.push("/transacoes")}>
            <ArrowLeft className="size-[22px]" />
          </BotaoIcone>
        }
      />

      <div className="flex flex-1 flex-col gap-4 pt-2">
        <BannerOffline atualizadoEm={dataUpdatedAt || undefined} />

        {isLoading && <EsqueletoLista linhas={6} />}

        {isError && <EstadoErro conteudo="as projeções" onTentarDeNovo={() => refetch()} />}

        {projecoes && projecoes.length === 0 && (
          <EstadoVazio
            icone={CalendarX2}
            titulo="Nenhuma projeção futura"
            descricao="Os lançamentos gerados e ainda não pagos aparecem aqui para revisão."
          />
        )}

        {projecoes && projecoes.length > 0 && (
          <>
            <FaixaChips>
              <Chip ativo={filtro === "todas"} contagem={projecoes.length} onClick={() => trocarFiltro("todas")}>
                Todas
              </Chip>
              <Chip
                ativo={filtro === "despesa"}
                contagem={contagem("despesa")}
                onClick={() => trocarFiltro("despesa")}
              >
                Despesas
              </Chip>
              <Chip
                ativo={filtro === "receita"}
                contagem={contagem("receita")}
                onClick={() => trocarFiltro("receita")}
              >
                Receitas
              </Chip>
            </FaixaChips>

            <div className="flex min-h-12 items-center justify-between gap-3 px-1">
              <p className="text-body-m text-text-2">
                {quantidade > 0
                  ? `${rotuloQuantidade(quantidade)} ${quantidade === 1 ? "selecionada" : "selecionadas"}`
                  : rotuloQuantidade(visiveis.length)}
              </p>
              {visiveis.length > 0 && (
                <Button variant="texto" size="sm" onClick={alternarTodas}>
                  {todasSelecionadas ? "Desmarcar todas" : "Selecionar todas"}
                </Button>
              )}
            </div>

            {visiveis.length === 0 ? (
              <EstadoVazio titulo="Nada por aqui com esse filtro." tracejado />
            ) : (
              <ListaProjecoes
                projecoes={visiveis}
                selecionadas={selecionadas}
                onAlternarSelecao={alternarSelecao}
                onAlternarGrupo={alternarGrupo}
                nomeCategoria={nomeCategoria}
                nomeOrigem={nomeOrigem}
              />
            )}

            {/* Barra de ação presa acima da barra inferior. */}
            <div className="sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-10 mt-auto rounded-[16px] border border-border bg-surface-raised p-2 shadow-2 min-[980px]:bottom-6">
              <Button
                variant="perigo"
                size="lg"
                className="w-full"
                disabled={quantidade === 0}
                onClick={() => setConfirmando(true)}
              >
                <Trash2 className="size-5" />
                {quantidade === 0
                  ? "Selecione projeções para excluir"
                  : `Excluir ${quantidade} ${quantidade === 1 ? "selecionada" : "selecionadas"}`}
              </Button>
            </div>
          </>
        )}
      </div>

      <Sheet open={confirmando} onOpenChange={setConfirmando}>
        <SheetCabecalho titulo="Excluir projeções" />
        <SheetCorpo>
          <p className="text-body-l text-text-1 text-pretty">
            Excluir {rotuloQuantidade(quantidade)}? Dá para desfazer logo em seguida.
          </p>
        </SheetCorpo>
        <SheetRodape>
          <Button variant="outline" size="lg" onClick={() => setConfirmando(false)}>
            Cancelar
          </Button>
          <Button variant="perigo" size="lg" onClick={confirmarExclusao}>
            Excluir
          </Button>
        </SheetRodape>
      </Sheet>
    </div>
  );
}

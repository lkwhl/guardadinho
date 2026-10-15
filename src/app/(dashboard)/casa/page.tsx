"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, House, Receipt, Repeat } from "lucide-react";

import { CategoriasCasa, DestaqueCasa, DividasCasa } from "@/components/casa/secoes-casa";
import { RegraFormDialog } from "@/components/regras/regra-form-dialog";
import { SheetDetalheRegra } from "@/components/regras/sheet-detalhe-regra";
import { SUFIXO_ORIGEM, valorDaRegra } from "@/components/regras/valor-regra";
import { LinhaLancamento } from "@/components/transacoes/linha-lancamento";
import { SheetDespesa } from "@/components/transacoes/sheet-despesa";
import { useSheetsLancamento } from "@/components/transacoes/sheets-lancamento";
import { AppBar, BotaoIcone } from "@/components/ui/app-bar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { BannerOffline, Esqueleto, EstadoErro, EstadoVazio } from "@/components/ui/estados";
import { Fab } from "@/components/ui/fab";
import { CartaoLista, ItemAcao, LinhaLista, TileDia } from "@/components/ui/lista";
import { Segmentado } from "@/components/ui/segmentado";
import { deslocarMes } from "@/components/ui/seletor-mes";
import { Sheet, SheetCabecalho, SheetCorpo } from "@/components/ui/sheet";
import { useResumoCasa } from "@/hooks/use-casa";
import { useCategorias } from "@/hooks/use-categorias";
import { useLancamentosDoMes } from "@/hooks/use-lancamentos";
import { useRegras } from "@/hooks/use-regras";
import { formatarMoeda, nomeMes, tituloMes } from "@/lib/formatacao";
import { valorLancamento } from "@/lib/lancamentos";
import type { RecurringRule } from "@/lib/schemas/regra.schema";
import { hojeSaoPaulo, mesAtualSaoPaulo } from "@/lib/utils";

type Aba = "lancamentos" | "contas" | "categorias";

function EsqueletoCasa() {
  return (
    <div role="status" aria-label="Carregando" className="flex flex-col gap-3.5">
      <Esqueleto className="h-[150px] rounded-[20px]" />
      <Esqueleto className="h-12" />
      <Esqueleto className="h-[280px]" />
    </div>
  );
}

/**
 * Casa (spec 038, RF49/RF50; spec 036): visão filtrada pelas categorias de
 * subtipo `casa` (ADR-126 do PRD). Lançamentos e contas vêm das mesmas
 * queries de Transações/Recorrentes — assim confirmar, pausar e lançar
 * aparecem aqui na hora (RF24); dívidas e os 12 meses vêm de `/api/casa`.
 */
export default function CasaPage() {
  const [mes, setMes] = useState(mesAtualSaoPaulo());
  const [aba, setAba] = useState<Aba>("lancamentos");
  const hoje = hojeSaoPaulo();

  const resumo = useResumoCasa(mes);
  const categorias = useCategorias();
  const regras = useRegras();
  const { lancamentos, isLoading: carregandoLancamentos, isError: erroLancamentos, refetch, atualizadoEm } =
    useLancamentosDoMes(mes);
  const sheets = useSheetsLancamento();

  const [acoesAbertas, setAcoesAbertas] = useState(false);
  const [regraFormAberto, setRegraFormAberto] = useState(false);
  const [regraEmEdicao, setRegraEmEdicao] = useState<RecurringRule | null>(null);
  const [regraDetalhe, setRegraDetalhe] = useState<RecurringRule | null>(null);
  const [detalheAberto, setDetalheAberto] = useState(false);
  const [despesaAberta, setDespesaAberta] = useState(false);

  const nomeCategoriaCasa = useMemo(
    () =>
      new Map(
        (categorias.data ?? [])
          .filter((c) => c.tipo === "despesa" && c.subtipo === "casa")
          .map((c) => [c.id, c.nome])
      ),
    [categorias.data]
  );

  // Mesmo recorte de `buscarResumoCasa`: despesas de categorias Casa do mês.
  const lancamentosCasa = useMemo(
    () =>
      (lancamentos ?? [])
        .filter(
          (l) => l.transacao.tipo === "despesa" && nomeCategoriaCasa.has(l.transacao.categoria_id)
        )
        .sort(
          (a, b) =>
            a.transacao.data.localeCompare(b.transacao.data) || a.nome.localeCompare(b.nome)
        ),
    [lancamentos, nomeCategoriaCasa]
  );

  const regrasCasa = useMemo(
    () =>
      (regras.data ?? [])
        .filter((r) => r.ativo && nomeCategoriaCasa.has(r.categoria_id))
        .sort((a, b) => a.dia_vencimento - b.dia_vencimento || a.nome.localeCompare(b.nome)),
    [regras.data, nomeCategoriaCasa]
  );
  const transacoesDoMes = useMemo(() => lancamentos?.map((l) => l.transacao), [lancamentos]);

  // Totais do mês a partir das linhas (refletem o otimista); antes delas, os do servidor.
  const totais = lancamentos
    ? {
        pago: lancamentosCasa
          .filter((l) => l.transacao.pago)
          .reduce((soma, l) => soma + valorLancamento(l.transacao), 0),
        total: lancamentosCasa.reduce((soma, l) => soma + valorLancamento(l.transacao), 0),
      }
    : resumo.data
      ? { pago: resumo.data.totais.mes.pago, total: resumo.data.totais.mes.total }
      : null;

  const carregando = resumo.isLoading || categorias.isLoading || carregandoLancamentos;
  const erro = resumo.isError || erroLancamentos;
  const semCategorias = resumo.data?.sem_categorias ?? false;

  function tentarDeNovo() {
    void resumo.refetch();
    void refetch();
  }

  function abrirRegra(regra: RecurringRule) {
    setRegraDetalhe(regra);
    setDetalheAberto(true);
  }

  function editarRegra(regra: RecurringRule | null) {
    setDetalheAberto(false);
    setAcoesAbertas(false);
    setRegraEmEdicao(regra);
    setRegraFormAberto(true);
  }

  const regraAtual = regraDetalhe
    ? (regras.data?.find((r) => r.id === regraDetalhe.id) ?? regraDetalhe)
    : null;

  return (
    <div className="flex flex-1 flex-col">
      <AppBar
        titulo="Casa"
        acoes={
          <div className="flex items-center">
            <BotaoIcone
              rotulo="Mês anterior"
              onClick={() => setMes(deslocarMes(mes, -1))}
              className="text-text-2"
            >
              <ChevronLeft className="size-[22px]" />
            </BotaoIcone>
            <span aria-live="polite" className="min-w-[92px] text-center text-[13px] text-text-3">
              {tituloMes(mes)}
            </span>
            <BotaoIcone
              rotulo="Próximo mês"
              onClick={() => setMes(deslocarMes(mes, 1))}
              className="text-text-2"
            >
              <ChevronRight className="size-[22px]" />
            </BotaoIcone>
          </div>
        }
      />

      <div className="flex flex-col gap-3.5 pb-16 pt-2">
        <BannerOffline atualizadoEm={atualizadoEm || undefined} />

        {carregando && <EsqueletoCasa />}

        {!carregando && erro && <EstadoErro conteudo="a Casa" onTentarDeNovo={tentarDeNovo} />}

        {!carregando && !erro && semCategorias && (
          <EstadoVazio
            icone={House}
            titulo="Nenhuma categoria da casa ainda"
            descricao="Crie (ou edite) uma categoria de despesa com o subtipo Casa para ver suas contas aqui."
            acao={
              <Link href="/categorias" className={buttonVariants({ variant: "tonal" })}>
                Ir para Categorias
              </Link>
            }
          />
        )}

        {!carregando && !erro && resumo.data && !semCategorias && totais && (
          <>
            <DestaqueCasa mes={mes} pago={totais.pago} total={totais.total} />

            <Segmentado
              rotulo="Visão da Casa"
              opcoes={[
                { valor: "lancamentos", rotulo: "Lançamentos" },
                { valor: "contas", rotulo: "Contas" },
                { valor: "categorias", rotulo: "Categorias" },
              ]}
              valor={aba}
              onChange={setAba}
            />

            {aba === "lancamentos" &&
              (lancamentosCasa.length === 0 ? (
                <EstadoVazio
                  titulo={`Nenhum lançamento da casa em ${nomeMes(mes)}`}
                  descricao="Gere a projeção do mês ou lance uma despesa avulsa pela “Nova conta”."
                  tracejado
                />
              ) : (
                <CartaoLista>
                  {lancamentosCasa.map((lancamento) => (
                    <LinhaLancamento
                      key={lancamento.transacao.id}
                      lancamento={lancamento}
                      hoje={hoje}
                      onConfirmar={sheets.confirmar}
                      onAbrir={sheets.abrir}
                    />
                  ))}
                </CartaoLista>
              ))}

            {aba === "contas" &&
              (regrasCasa.length === 0 ? (
                <EstadoVazio
                  titulo="Nenhuma conta recorrente da casa"
                  descricao="Água, luz, internet: cadastre pela “Nova conta”."
                  tracejado
                />
              ) : (
                <CartaoLista>
                  {regrasCasa.map((regra) => {
                    const valor = valorDaRegra(regra, transacoesDoMes);
                    const variavel = regra.tipo_valor === "variavel";
                    return (
                      <LinhaLista
                        key={regra.id}
                        inicio={<TileDia dia={regra.dia_vencimento} />}
                        titulo={regra.nome}
                        badge={regra.essencial ? <Badge tom="essencial">Essencial</Badge> : undefined}
                        meta={`${nomeCategoriaCasa.get(regra.categoria_id)} · ${SUFIXO_ORIGEM[valor.origem]}`}
                        fim={
                          <span className="valor shrink-0 text-body-l font-semibold text-text-1">
                            {valor.valor === null
                              ? "—"
                              : `${variavel ? "≈ " : ""}${formatarMoeda(valor.valor)}`}
                          </span>
                        }
                        onClick={() => abrirRegra(regra)}
                      />
                    );
                  })}
                </CartaoLista>
              ))}

            {aba === "categorias" && (
              <CategoriasCasa
                categorias={resumo.data.totais.distribuicao_12}
                total={resumo.data.totais.proximos_12}
              />
            )}

            <DividasCasa dividas={resumo.data.dividas} />
          </>
        )}
      </div>

      {resumo.data && !semCategorias && (
        <Fab rotulo="Nova conta" onClick={() => setAcoesAbertas(true)} />
      )}

      {sheets.elementos}

      <Sheet open={acoesAbertas} onOpenChange={setAcoesAbertas}>
        <SheetCabecalho titulo="Nova conta da casa" />
        <SheetCorpo className="flex flex-col px-2">
          <ItemAcao
            icone={Repeat}
            titulo="Conta recorrente"
            subtitulo="Água, luz, internet — se repete todo mês."
            onClick={() => editarRegra(null)}
          />
          <ItemAcao
            icone={Receipt}
            titulo="Despesa avulsa"
            subtitulo="Um móvel, um conserto — acontece uma vez."
            onClick={() => {
              setAcoesAbertas(false);
              setDespesaAberta(true);
            }}
          />
        </SheetCorpo>
      </Sheet>

      <SheetDetalheRegra
        regra={regraAtual}
        valor={regraAtual ? valorDaRegra(regraAtual, transacoesDoMes) : null}
        nomeCategoria={regraAtual ? (nomeCategoriaCasa.get(regraAtual.categoria_id) ?? "") : ""}
        open={detalheAberto}
        onOpenChange={setDetalheAberto}
        onEditar={editarRegra}
        subtipo="casa"
      />

      <RegraFormDialog
        open={regraFormAberto}
        onOpenChange={setRegraFormAberto}
        regra={regraEmEdicao}
        subtipoCategoria="casa"
      />

      <SheetDespesa open={despesaAberta} onOpenChange={setDespesaAberta} modo="casa" />
    </div>
  );
}

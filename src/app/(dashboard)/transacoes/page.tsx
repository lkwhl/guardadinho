"use client";

import { useState } from "react";
import { CalendarPlus, EllipsisVertical, ListChecks, PencilLine } from "lucide-react";

import { EditarReceitaEmMassaDialog } from "@/components/transacoes/editar-receita-em-massa-dialog";
import { LinhaLancamento } from "@/components/transacoes/linha-lancamento";
import { SheetDespesa } from "@/components/transacoes/sheet-despesa";
import { SheetGerarProjecao } from "@/components/transacoes/sheet-gerar-projecao";
import { useSheetsLancamento } from "@/components/transacoes/sheets-lancamento";
import { totaisDosLancamentos } from "@/components/transacoes/totais-mes";
import { AppBar, BotaoIcone } from "@/components/ui/app-bar";
import { Button } from "@/components/ui/button";
import { Chip, FaixaChips } from "@/components/ui/chip";
import { BannerOffline, Esqueleto, EstadoErro, EstadoVazio } from "@/components/ui/estados";
import { Fab } from "@/components/ui/fab";
import { CabecalhoGrupo, CartaoLista, ItemAcao } from "@/components/ui/lista";
import { SeletorMes } from "@/components/ui/seletor-mes";
import { Sheet, SheetCabecalho, SheetCorpo } from "@/components/ui/sheet";
import { useResumoDashboard } from "@/hooks/use-dashboard";
import { useLancamentosDoMes } from "@/hooks/use-lancamentos";
import { formatarMilCompacto, nomeMes } from "@/lib/formatacao";
import { agruparTransacoes, contarFiltros, type FiltroTransacoes } from "@/lib/lancamentos";
import { hojeSaoPaulo, mesAtualSaoPaulo } from "@/lib/utils";

const CHIPS: { valor: FiltroTransacoes; rotulo: string }[] = [
  { valor: "todas", rotulo: "Todas" },
  { valor: "apagar", rotulo: "A pagar" },
  { valor: "pagas", rotulo: "Pagas" },
  { valor: "receitas", rotulo: "Receitas" },
];

/** Resumo Receitas · Despesas · Sobra do mês (RF31). */
function ResumoMes({ receita, despesa }: { receita?: number; despesa?: number }) {
  const vazio = receita === undefined || despesa === undefined;
  const colunas = [
    { rotulo: "Receitas", valor: receita, classe: "text-positive" },
    { rotulo: "Despesas", valor: despesa, classe: "text-text-1" },
    { rotulo: "Sobra", valor: vazio ? undefined : receita - despesa, classe: "text-text-1" },
  ];
  return (
    <div className="grid grid-cols-3 rounded-[14px] border border-border bg-surface-card">
      {colunas.map((coluna, i) => (
        <div key={coluna.rotulo} className={i > 0 ? "border-l border-divider px-3.5 py-3" : "px-3.5 py-3"}>
          <p className="text-caption text-text-3">{coluna.rotulo}</p>
          <p className={`valor mt-0.5 truncate text-body-l font-semibold ${coluna.classe}`}>
            {coluna.valor === undefined ? "—" : formatarMilCompacto(coluna.valor)}
          </p>
        </div>
      ))}
    </div>
  );
}

/** Transações do mês (spec 038, RF31–RF33). */
export default function TransacoesPage() {
  const mesAtual = mesAtualSaoPaulo();
  const hoje = hojeSaoPaulo();
  const [mes, setMes] = useState(mesAtual);
  const [filtro, setFiltro] = useState<FiltroTransacoes>("todas");
  const [acoesAbertas, setAcoesAbertas] = useState(false);
  const [gerarAberto, setGerarAberto] = useState(false);
  const [mesGerar, setMesGerar] = useState<string | undefined>(undefined);
  const [receitaMassaAberta, setReceitaMassaAberta] = useState(false);
  const [despesaAberta, setDespesaAberta] = useState(false);

  const { lancamentos, isLoading, isError, refetch, atualizadoEm } = useLancamentosDoMes(mes);
  const resumo = useResumoDashboard();
  const sheets = useSheetsLancamento();

  const doResumo = resumo.data?.meses.find((m) => m.mes_referencia === mes);
  const vazio = lancamentos ? lancamentos.length === 0 : doResumo?.sem_dados;
  const semProjecao = mes >= mesAtual && vazio === true;
  const legenda =
    mes === mesAtual
      ? "mês atual"
      : mes < mesAtual
        ? "fechado"
        : vazio === undefined
          ? undefined
          : vazio
            ? "sem projeção"
            : "previsto";

  const totais = lancamentos && lancamentos.length > 0 ? totaisDosLancamentos(lancamentos, "atual") : null;
  const contagens = lancamentos ? contarFiltros(lancamentos) : null;
  const grupos = lancamentos ? agruparTransacoes(lancamentos, filtro, hoje) : [];

  function abrirGerar(mesInicial?: string) {
    setMesGerar(mesInicial);
    setAcoesAbertas(false);
    setGerarAberto(true);
  }

  function trocarMes(novo: string) {
    setMes(novo);
    setFiltro("todas");
  }

  return (
    <div className="flex flex-1 flex-col pb-28">
      <AppBar
        titulo="Transações"
        acoes={
          <BotaoIcone rotulo="Mais opções" onClick={() => setAcoesAbertas(true)}>
            <EllipsisVertical className="size-[22px]" />
          </BotaoIcone>
        }
      />
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 -mx-4 border-b border-border bg-surface-app px-1 min-[980px]:mx-0">
        <SeletorMes mes={mes} onChange={trocarMes} legenda={legenda} />
      </div>

      <div className="flex flex-col gap-3 pt-4">
        <BannerOffline atualizadoEm={atualizadoEm || undefined} />

        {isError ? (
          <EstadoErro conteudo="as transações" onTentarDeNovo={() => void refetch()} />
        ) : isLoading || !lancamentos ? (
          <div className="flex flex-col gap-3">
            <Esqueleto className="h-[66px]" />
            <div className="flex gap-2">
              {CHIPS.map((chip) => (
                <Esqueleto key={chip.valor} className="h-10 w-20 rounded-full" />
              ))}
            </div>
            <Esqueleto className="h-[340px]" />
          </div>
        ) : (
          <>
            <ResumoMes receita={totais?.receita} despesa={totais?.despesa} />
            <FaixaChips>
              {CHIPS.map((chip) => (
                <Chip
                  key={chip.valor}
                  ativo={filtro === chip.valor}
                  contagem={chip.valor === "todas" ? undefined : contagens?.[chip.valor]}
                  onClick={() => setFiltro(chip.valor)}
                  className="h-10"
                >
                  {chip.rotulo}
                </Chip>
              ))}
            </FaixaChips>

            {mes === mesAtual && filtro !== "pagas" && lancamentos.length > 0 && (
              <p className="px-1 text-[13px] leading-[18px] text-text-3">
                Toque no círculo para confirmar um pagamento.
              </p>
            )}

            {grupos.map((grupo) => (
              <section key={grupo.chave} className="flex flex-col gap-1">
                <CabecalhoGrupo titulo={grupo.titulo} total={grupo.total} tom={grupo.tom} />
                <CartaoLista>
                  {grupo.lancamentos.map((lancamento) => (
                    <LinhaLancamento
                      key={lancamento.transacao.id}
                      lancamento={lancamento}
                      hoje={hoje}
                      onConfirmar={sheets.confirmar}
                      onAbrir={sheets.abrir}
                    />
                  ))}
                </CartaoLista>
              </section>
            ))}

            {lancamentos.length > 0 && grupos.length === 0 && (
              <p className="my-6 text-center text-body-m text-text-2">
                Nada por aqui com esse filtro.
              </p>
            )}

            {semProjecao && (
              <EstadoVazio
                icone={CalendarPlus}
                tracejado
                titulo="Este mês ainda não tem projeção"
                descricao="Gere a projeção para ver as contas previstas."
                acao={<Button onClick={() => abrirGerar(mes)}>Gerar projeção</Button>}
              />
            )}
            {lancamentos.length === 0 && !semProjecao && (
              <EstadoVazio
                titulo={`Nenhum lançamento em ${nomeMes(mes)}`}
                descricao="Este mês não teve contas nem receitas registradas."
              />
            )}
          </>
        )}
      </div>

      <Fab rotulo="Despesa" onClick={() => setDespesaAberta(true)} />

      <Sheet open={acoesAbertas} onOpenChange={setAcoesAbertas}>
        <SheetCabecalho titulo="Transações" />
        <SheetCorpo className="flex flex-col px-2 pb-4">
          <ItemAcao
            icone={CalendarPlus}
            titulo="Gerar projeção"
            subtitulo="Cria os lançamentos dos próximos meses"
            onClick={() => abrirGerar()}
          />
          <ItemAcao
            icone={PencilLine}
            titulo="Editar receita em massa"
            subtitulo="Atualiza várias receitas futuras de uma vez"
            onClick={() => {
              setAcoesAbertas(false);
              setReceitaMassaAberta(true);
            }}
          />
          <ItemAcao
            icone={ListChecks}
            titulo="Gerenciar projeções"
            subtitulo="Revise e exclua projeções em lote"
            href="/transacoes/projecoes"
            onClick={() => setAcoesAbertas(false)}
          />
        </SheetCorpo>
      </Sheet>

      <SheetGerarProjecao open={gerarAberto} onOpenChange={setGerarAberto} mesInicial={mesGerar} />
      <EditarReceitaEmMassaDialog open={receitaMassaAberta} onOpenChange={setReceitaMassaAberta} />
      <SheetDespesa open={despesaAberta} onOpenChange={setDespesaAberta} modo="despesa" />
      {sheets.elementos}
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, EllipsisVertical, PiggyBank, Settings, Trash2 } from "lucide-react";

import { ConfiguracaoDialog } from "@/components/investimentos/configuracao-dialog";
import { ResgateDialog } from "@/components/investimentos/resgate-dialog";
import {
  CardMovimentacoes,
  CardParaGuardar,
  CardPodeGastar,
  CardsReservaMeta,
  DestaqueGuardado,
  formatarPercentual,
} from "@/components/investimentos/secoes-investimentos";
import { SheetDespesa } from "@/components/transacoes/sheet-despesa";
import { AppBar, BotaoIcone } from "@/components/ui/app-bar";
import { buttonVariants } from "@/components/ui/button";
import { BannerOffline, Esqueleto, EstadoErro, EstadoVazio } from "@/components/ui/estados";
import { Fab } from "@/components/ui/fab";
import { ItemAcao } from "@/components/ui/lista";
import { Sheet, SheetCabecalho, SheetCorpo } from "@/components/ui/sheet";
import { SheetDetalhe } from "@/components/ui/sheet-detalhe";
import { useAcaoDesfazivel } from "@/hooks/use-acao-desfazivel";
import {
  investimentosKeys,
  useExcluirResgate,
  useResumoInvestimentos,
} from "@/hooks/use-investimentos";
import { dataPorExtenso, formatarMoeda, mesAnoCurto } from "@/lib/formatacao";
import type { Movimentacao, ResumoInvestimentos } from "@/lib/queries/investimentos";

function EsqueletoInvestimentos() {
  return (
    <div role="status" aria-label="Carregando" className="flex flex-col gap-3.5">
      <Esqueleto className="h-[140px] rounded-[20px]" />
      <Esqueleto className="h-[132px]" />
      <div className="grid grid-cols-2 gap-3">
        <Esqueleto className="h-[124px]" />
        <Esqueleto className="h-[124px]" />
      </div>
      <Esqueleto className="h-[240px]" />
    </div>
  );
}

/**
 * Investimentos (spec 038, RF51; spec 037): guardado, verba do ciclo atual,
 * reserva mínima, meta, "Para guardar" por ciclo e movimentações. Configurar
 * e resgate ficam no menu; o FAB registra aporte.
 */
export default function InvestimentosPage() {
  const { data: resumo, isLoading, isError, refetch, dataUpdatedAt } = useResumoInvestimentos();
  const excluirResgate = useExcluirResgate();
  const agendar = useAcaoDesfazivel();

  const [acoesAbertas, setAcoesAbertas] = useState(false);
  const [configuracaoAberta, setConfiguracaoAberta] = useState(false);
  const [resgateAberto, setResgateAberto] = useState(false);
  const [aporteAberto, setAporteAberto] = useState(false);
  const [reservaAberta, setReservaAberta] = useState(false);
  const [resgate, setResgate] = useState<Movimentacao | null>(null);
  const [resgateDetalheAberto, setResgateDetalheAberto] = useState(false);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);

  function abrirResgate(movimentacao: Movimentacao) {
    setResgate(movimentacao);
    setConfirmandoExclusao(false);
    setResgateDetalheAberto(true);
  }

  function excluir(movimentacao: Movimentacao) {
    setResgateDetalheAberto(false);
    setConfirmandoExclusao(false);
    agendar({
      mensagem: "Resgate excluído",
      chaves: [investimentosKeys.resumo],
      // O valor volta para o guardado (spec 037, RF10).
      aplicar: (queryClient) =>
        queryClient.setQueryData<ResumoInvestimentos>(investimentosKeys.resumo, (atual) =>
          atual
            ? {
                ...atual,
                movimentacoes: atual.movimentacoes.filter(
                  (m) => !(m.tipo === "resgate" && m.id === movimentacao.id)
                ),
                guardado: {
                  ...atual.guardado,
                  resgates: atual.guardado.resgates - movimentacao.valor,
                  total: atual.guardado.total + movimentacao.valor,
                },
              }
            : atual
        ),
      executar: () => excluirResgate.mutateAsync(movimentacao.id),
      mensagemErro: "Não deu para excluir o resgate. Tente de novo.",
    });
  }

  const cicloAtual = resumo ? (resumo.ciclos.find((c) => c.atual) ?? resumo.ciclos[0]) : undefined;
  const reserva = resumo?.reserva ?? null;

  return (
    <div className="flex flex-1 flex-col">
      <AppBar
        titulo="Investimentos"
        acoes={
          <BotaoIcone rotulo="Mais opções" onClick={() => setAcoesAbertas(true)} disabled={!resumo}>
            <EllipsisVertical className="size-[22px]" />
          </BotaoIcone>
        }
      />

      <div className="flex flex-col gap-3.5 pb-16 pt-2">
        <BannerOffline atualizadoEm={dataUpdatedAt || undefined} />

        {isLoading && <EsqueletoInvestimentos />}

        {isError && <EstadoErro conteudo="os investimentos" onTentarDeNovo={() => refetch()} />}

        {resumo && (
          <>
            {!resumo.tem_categoria_investimento && (
              <EstadoVazio
                icone={PiggyBank}
                titulo="Sem categoria de investimento"
                descricao="Para registrar aportes, crie uma categoria de despesa com o subtipo Investimento."
                acao={
                  <Link href="/categorias" className={buttonVariants({ variant: "tonal" })}>
                    Ir para Categorias
                  </Link>
                }
              />
            )}

            <DestaqueGuardado guardado={resumo.guardado} />

            <CardPodeGastar ciclo={cicloAtual} onConfigurar={() => setConfiguracaoAberta(true)} />

            <CardsReservaMeta
              reserva={resumo.reserva}
              meta={resumo.meta}
              onAbrirReserva={() => setReservaAberta(true)}
              onConfigurar={() => setConfiguracaoAberta(true)}
            />

            {resumo.ciclos.length > 0 && (
              <CardParaGuardar ciclos={resumo.ciclos} total={resumo.total_sobra_12_ciclos} />
            )}

            <CardMovimentacoes movimentacoes={resumo.movimentacoes} onAbrirResgate={abrirResgate} />

            <ConfiguracaoDialog
              open={configuracaoAberta}
              onOpenChange={setConfiguracaoAberta}
              configuracao={resumo.configuracao}
            />
          </>
        )}
      </div>

      {resumo?.tem_categoria_investimento && (
        <Fab rotulo="Aporte" onClick={() => setAporteAberto(true)} />
      )}

      <Sheet open={acoesAbertas} onOpenChange={setAcoesAbertas}>
        <SheetCabecalho titulo="Investimentos" />
        <SheetCorpo className="flex flex-col px-2">
          <ItemAcao
            icone={Settings}
            titulo="Configurar"
            subtitulo="Verba mensal, meta e saldo inicial"
            onClick={() => {
              setAcoesAbertas(false);
              setConfiguracaoAberta(true);
            }}
          />
          <ItemAcao
            icone={ArrowDownToLine}
            titulo="Registrar resgate"
            subtitulo="Tira um valor do guardado"
            onClick={() => {
              setAcoesAbertas(false);
              setResgateAberto(true);
            }}
          />
        </SheetCorpo>
      </Sheet>

      <SheetDetalhe
        open={reservaAberta && !!reserva}
        onOpenChange={setReservaAberta}
        titulo="Reserva mínima"
        valor={reserva?.valor}
        subtitulo={
          reserva
            ? `6 meses de essenciais · ${mesAnoCurto(reserva.primeiro_mes)} a ${mesAnoCurto(reserva.ultimo_mes)}`
            : undefined
        }
        linhas={
          reserva
            ? [
                {
                  rotulo: "Atingido",
                  valor: reserva.percentual === null ? "—" : formatarPercentual(reserva.percentual),
                },
                {
                  rotulo: "Falta",
                  valor: reserva.falta > 0 ? formatarMoeda(reserva.falta) : "reserva atingida",
                  destaque: true,
                },
                ...reserva.itens.map((item) => ({
                  rotulo: `${item.nome} · ${item.origem === "regra" ? "conta" : "dívida"}`,
                  valor: formatarMoeda(item.valor),
                })),
              ]
            : undefined
        }
        extra={
          reserva && reserva.meses_sem_projecao > 0 ? (
            <p className="rounded-[14px] bg-caution-bg px-4 py-3 text-body-m text-caution">
              {reserva.meses_sem_projecao}{" "}
              {reserva.meses_sem_projecao === 1 ? "mês sem projeção" : "meses sem projeção"} — a
              reserva pode estar subestimada. Gere a projeção em Transações.
            </p>
          ) : undefined
        }
      />

      <SheetDetalhe
        open={resgateDetalheAberto && !!resgate}
        onOpenChange={setResgateDetalheAberto}
        titulo={resgate?.descricao ?? "Resgate"}
        valor={resgate?.valor}
        subtitulo="Resgate"
        linhas={
          resgate
            ? [
                { rotulo: "Data", valor: dataPorExtenso(resgate.data) },
                { rotulo: "Efeito", valor: "reduz o guardado" },
              ]
            : undefined
        }
        acoes={
          resgate
            ? [
                {
                  icone: Trash2,
                  titulo: "Excluir resgate",
                  subtitulo: "O valor volta para o guardado",
                  destrutivo: true,
                  onClick: () => setConfirmandoExclusao(true),
                },
              ]
            : undefined
        }
        confirmacaoExclusao={
          resgate && confirmandoExclusao
            ? {
                texto: `Excluir o resgate de ${formatarMoeda(resgate.valor)}? O valor volta para o guardado. Dá para desfazer logo em seguida.`,
                onCancelar: () => setConfirmandoExclusao(false),
                onConfirmar: () => excluir(resgate),
              }
            : null
        }
      />

      <ResgateDialog open={resgateAberto} onOpenChange={setResgateAberto} />
      <SheetDespesa open={aporteAberto} onOpenChange={setAporteAberto} modo="aporte" />
    </div>
  );
}

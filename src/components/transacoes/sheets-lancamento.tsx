"use client";

import { useCallback, useState } from "react";
import { CircleCheck, Pencil, Trash2 } from "lucide-react";

import { PreviaQuitacao } from "@/components/dividas/previa-quitacao";
import {
  AvulsaFormDialog,
  type AvulsaEmEdicao,
} from "@/components/transacoes/avulsa-form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetCabecalho, SheetCorpo, SheetRodape, useSheet } from "@/components/ui/sheet";
import { SheetDetalhe, type AcaoDetalhe } from "@/components/ui/sheet-detalhe";
import { LinhaSwitch } from "@/components/ui/switch";
import { TecladoNumerico, ValorDigitado } from "@/components/ui/teclado-numerico";
import { useAcaoDesfazivel } from "@/hooks/use-acao-desfazivel";
import { useQuitarAntecipadamente } from "@/hooks/use-dividas";
import {
  useExcluirAvulsa,
  useExcluirTransacao,
  useMarcarComoPaga,
} from "@/hooks/use-transacoes";
import { useValorCentavos } from "@/hooks/use-valor-centavos";
import { formatarMoeda, nomeMes } from "@/lib/formatacao";
import {
  rotuloVencimento,
  statusLancamento,
  valorLancamento,
  type Lancamento,
} from "@/lib/lancamentos";
import type { EstrategiaQuitacaoAntecipada } from "@/lib/schemas/quitacao-antecipada.schema";
import type { Transacao } from "@/lib/schemas/transacao.schema";
import { calcularPlanoQuitacaoAntecipada, cn, hojeSaoPaulo } from "@/lib/utils";

/** Prefixo dos lançamentos otimistas ainda não gravados (`SheetDespesa`). */
export const PREFIXO_PENDENTE = "pendente-";

/** "15 de outubro" */
function dataPorDia(dataIso: string) {
  return `${Number(dataIso.slice(8, 10))} de ${nomeMes(dataIso.slice(0, 7))}`;
}

/** Receita de MEI/CLT/Outros exige o valor líquido manual (ADR-056, spec 024). */
function exigeValorLiquido(transacao: Transacao) {
  return (
    transacao.tipo === "receita" &&
    transacao.fonte_tipo !== null &&
    transacao.fonte_tipo !== "nota_fiscal"
  );
}

/** Despesa avulsa: manual, sem regra, dívida nem fonte (spec 036, ADR-003). */
function ehAvulsa(lancamento: Lancamento) {
  return lancamento.transacao.origem === "manual" && lancamento.origem === "avulsa";
}

function origemLancamento(lancamento: Lancamento) {
  const { transacao, parcela } = lancamento;
  if (transacao.origem === "manual") return "Despesa avulsa";
  if (lancamento.origem === "divida") {
    return parcela ? `Dívida · parcela ${parcela.numero} de ${parcela.total}` : "Dívida";
  }
  if (transacao.tipo === "receita") return "Fonte de renda";
  return `Conta recorrente · ${lancamento.variavel ? "variável" : "fixa"}`;
}

/** Sufixo da dica do previsto quando o valor é estimado (RF21). */
function sufixoEstimativa(lancamento: Lancamento) {
  if (lancamento.variavel) return " · média de 3 meses";
  if (lancamento.transacao.valor_projetado !== null) return " · estimado";
  return "";
}

function ConteudoConfirmar({ lancamento }: { lancamento: Lancamento }) {
  const { fechar } = useSheet();
  const agendar = useAcaoDesfazivel();
  const marcarComoPaga = useMarcarComoPaga();
  const quitarAntecipadamente = useQuitarAntecipadamente();

  const { transacao, divida } = lancamento;
  const hoje = hojeSaoPaulo();
  const receita = transacao.tipo === "receita";
  const previsto = valorLancamento(transacao);
  const { valor, digitar, apagar, definir } = useValorCentavos(previsto);
  const [quitacao, setQuitacao] = useState(false);
  const [estrategia, setEstrategia] =
    useState<EstrategiaQuitacaoAntecipada>("manter_quantidade_parcelas");

  // RF02 (spec 023): quitação antecipada só para parcela de dívida ativa.
  const podeQuitar = !!divida?.ativo;
  const comQuitacao = podeQuitar && quitacao;
  const status = statusLancamento(transacao, hoje);
  const igual = Math.abs(valor - previsto) < 0.005;
  const diferenca = Math.abs(valor - previsto);

  function confirmar() {
    if (valor <= 0) return;
    const id = transacao.id;
    const mes = transacao.mes_referencia;
    const liquidoManual = exigeValorLiquido(transacao);
    const plano =
      comQuitacao && divida
        ? calcularPlanoQuitacaoAntecipada({
            parcelasRestantesAntes: divida.parcelas_restantes,
            valorParcelaAtual: divida.valor_parcela,
            valorAbatido: valor,
            incluiTransacaoAtual: true,
            estrategia,
          })
        : null;

    fechar();
    agendar<unknown>({
      mensagem: `${receita ? "Recebimento" : "Pagamento"} de ${lancamento.nome} confirmado`,
      chaves: [["transacoes"], ["projecao"], ["dividas"]],
      aplicar: (queryClient) =>
        queryClient.setQueryData<Transacao[]>(["transacoes", mes], (lista) =>
          lista?.map((t) =>
            t.id === id
              ? { ...t, pago: true, valor, valor_liquido: liquidoManual ? valor : null }
              : t
          )
        ),
      // Mesmo payload do diálogo anterior (spec 023): o valor inteiro vai com
      // `transacao_id`; sem estratégia quando o valor quita a dívida.
      executar: () =>
        comQuitacao && divida
          ? quitarAntecipadamente.mutateAsync({
              id: divida.id,
              input: {
                valor,
                estrategia: plano?.quitada ? undefined : estrategia,
                transacao_id: id,
              },
            })
          : marcarComoPaga.mutateAsync({
              id,
              valor,
              valorLiquido: liquidoManual ? valor : undefined,
            }),
      mensagemErro: `Não deu para confirmar o ${receita ? "recebimento" : "pagamento"}. Tente de novo.`,
    });
  }

  return (
    <>
      <SheetCabecalho titulo={receita ? "Confirmar recebimento" : "Confirmar pagamento"} />
      <SheetCorpo className="flex flex-col gap-3 pb-2">
        <div className="flex items-center gap-3 rounded-[14px] bg-surface-field px-3.5 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-body-l font-semibold text-text-1">{lancamento.nome}</p>
            <p className="mt-0.5 truncate text-[13px] leading-[18px] text-text-3">
              {rotuloVencimento(transacao, hoje)} · {lancamento.categoria_nome}
            </p>
          </div>
          <Badge tom={status.tom}>{status.rotulo}</Badge>
        </div>

        <div className="flex flex-col items-center pb-0.5 pt-1">
          <ValorDigitado rotulo={receita ? "Valor recebido" : "Valor pago"} valor={valor} />
          <button
            type="button"
            onClick={() => definir(previsto)}
            className={cn(
              "mt-1.5 inline-flex min-h-8 items-center rounded-full px-3 text-[13px] font-semibold",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
              igual ? "bg-divider text-text-2" : "bg-caution-bg text-caution"
            )}
          >
            {igual
              ? `Previsto ${formatarMoeda(previsto)}${sufixoEstimativa(lancamento)}`
              : `${formatarMoeda(diferenca)} ${valor > previsto ? "acima" : "abaixo"} do previsto · usar ${formatarMoeda(previsto)}`}
          </button>
        </div>

        {podeQuitar && divida && (
          <>
            <LinhaSwitch
              titulo="Inclui quitação antecipada"
              descricao="O valor acima da parcela abate o saldo"
              checked={quitacao}
              onCheckedChange={setQuitacao}
              className="min-h-14 rounded-[14px] border border-border bg-surface-card px-3.5"
            />
            {quitacao && (
              <PreviaQuitacao
                estrategia={estrategia}
                onEstrategia={setEstrategia}
                parcelasRestantes={divida.parcelas_restantes}
                valorParcela={divida.valor_parcela}
                valorAbatido={valor}
                incluiTransacaoAtual
                prefixo="Depois deste pagamento"
              />
            )}
          </>
        )}

        <TecladoNumerico onDigitar={digitar} onApagar={apagar} />
      </SheetCorpo>
      <SheetRodape>
        <Button size="lg" disabled={valor <= 0} onClick={confirmar}>
          {valor > 0 ? `Confirmar ${formatarMoeda(valor)}` : "Digite um valor"}
        </Button>
      </SheetRodape>
    </>
  );
}

function DetalheLancamento({
  lancamento,
  open,
  onOpenChange,
  onConfirmar,
  onEditar,
}: {
  lancamento: Lancamento | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirmar: (lancamento: Lancamento) => void;
  onEditar: (avulsa: AvulsaEmEdicao) => void;
}) {
  const agendar = useAcaoDesfazivel();
  const excluirAvulsa = useExcluirAvulsa();
  const excluirTransacao = useExcluirTransacao();
  const [excluindo, setExcluindo] = useState(false);

  function mudarAbertura(aberto: boolean) {
    if (!aberto) setExcluindo(false);
    onOpenChange(aberto);
  }

  if (!lancamento) {
    return <SheetDetalhe open={false} onOpenChange={mudarAbertura} titulo="" />;
  }

  const { transacao } = lancamento;
  const hoje = hojeSaoPaulo();
  const receita = transacao.tipo === "receita";
  const status = statusLancamento(transacao, hoje);
  const avulsa = ehAvulsa(lancamento);

  const linhas = [
    { rotulo: transacao.pago ? "Data" : "Vencimento", valor: dataPorDia(transacao.data) },
    { rotulo: "Categoria", valor: lancamento.categoria_nome },
    { rotulo: "Origem", valor: origemLancamento(lancamento) },
    ...(lancamento.variavel
      ? [{ rotulo: "Estimativa", valor: "Média dos últimos 3 pagamentos" }]
      : []),
    ...(receita && transacao.valor_liquido !== null && transacao.valor_liquido !== transacao.valor
      ? [{ rotulo: "Valor da nota", valor: formatarMoeda(transacao.valor) }]
      : []),
  ];

  function excluir() {
    const id = transacao.id;
    const mes = transacao.mes_referencia;
    mudarAbertura(false);
    agendar({
      mensagem: `${lancamento!.nome} excluído`,
      chaves: [["transacoes"], ["projecao"], ["dividas"]],
      aplicar: (queryClient) =>
        queryClient.setQueryData<Transacao[]>(["transacoes", mes], (lista) =>
          lista?.filter((t) => t.id !== id)
        ),
      executar: () => (avulsa ? excluirAvulsa.mutateAsync(id) : excluirTransacao.mutateAsync(id)),
      mensagemErro: "Não deu para excluir. Tente de novo.",
    });
  }

  const acoes: AcaoDetalhe[] = [];
  if (!transacao.pago) {
    // Só avulsa a pagar é editável no servidor (spec 036, RF12/RF13).
    if (avulsa && !receita) {
      acoes.push({
        icone: Pencil,
        titulo: "Editar",
        onClick: () => {
          mudarAbertura(false);
          onEditar({
            id: transacao.id,
            categoria_id: transacao.categoria_id,
            data: transacao.data,
            valor: transacao.valor,
            descricao: transacao.descricao,
          });
        },
      });
    }
    if (avulsa || transacao.origem === "gerado") {
      acoes.push({
        icone: Trash2,
        titulo: "Excluir lançamento",
        destrutivo: true,
        onClick: () => setExcluindo(true),
      });
    }
  }

  return (
    <SheetDetalhe
      open={open}
      onOpenChange={mudarAbertura}
      titulo={lancamento.nome}
      valor={valorLancamento(transacao)}
      subtitulo={
        transacao.pago
          ? receita
            ? "Recebido"
            : "Pago"
          : lancamento.variavel
            ? "Valor estimado"
            : "Valor previsto"
      }
      badge={<Badge tom={status.tom}>{status.rotulo}</Badge>}
      linhas={linhas}
      acoes={acoes}
      primario={
        transacao.pago
          ? undefined
          : {
              rotulo: receita ? "Confirmar recebimento" : "Confirmar pagamento",
              icone: CircleCheck,
              onClick: () => {
                mudarAbertura(false);
                onConfirmar(lancamento);
              },
            }
      }
      confirmacaoExclusao={
        excluindo
          ? {
              texto: `Excluir “${lancamento.nome}” de ${nomeMes(transacao.mes_referencia)}? Dá para desfazer logo em seguida.`,
              onCancelar: () => setExcluindo(false),
              onConfirmar: excluir,
            }
          : null
      }
    />
  );
}

/**
 * Sheets de lançamento compartilhados por Início, Transações e Casa (spec
 * 038, RF20–RF23, RF29, RF40): confirmar pagamento/recebimento (com
 * quitação antecipada opcional) e detalhe. A página renderiza `elementos`
 * uma vez e chama `confirmar`/`abrir` a partir das linhas.
 */
export function useSheetsLancamento() {
  const [confirmando, setConfirmando] = useState<Lancamento | null>(null);
  const [confirmarAberto, setConfirmarAberto] = useState(false);
  const [detalhe, setDetalhe] = useState<Lancamento | null>(null);
  const [detalheAberto, setDetalheAberto] = useState(false);
  const [editando, setEditando] = useState<AvulsaEmEdicao | null>(null);
  const [edicaoAberta, setEdicaoAberta] = useState(false);

  const abrir = useCallback((lancamento: Lancamento) => {
    if (lancamento.transacao.id.startsWith(PREFIXO_PENDENTE)) return;
    setDetalhe(lancamento);
    setDetalheAberto(true);
  }, []);

  const confirmar = useCallback(
    (lancamento: Lancamento) => {
      if (lancamento.transacao.id.startsWith(PREFIXO_PENDENTE)) return;
      if (lancamento.transacao.pago) {
        abrir(lancamento);
        return;
      }
      setConfirmando(lancamento);
      setConfirmarAberto(true);
    },
    [abrir]
  );

  const elementos = (
    <>
      <Sheet open={confirmarAberto} onOpenChange={setConfirmarAberto}>
        {confirmando && (
          <ConteudoConfirmar key={confirmando.transacao.id} lancamento={confirmando} />
        )}
      </Sheet>
      <DetalheLancamento
        lancamento={detalhe}
        open={detalheAberto}
        onOpenChange={setDetalheAberto}
        onConfirmar={confirmar}
        onEditar={(avulsa) => {
          setEditando(avulsa);
          setEdicaoAberta(true);
        }}
      />
      <AvulsaFormDialog open={edicaoAberta} onOpenChange={setEdicaoAberta} avulsa={editando} />
    </>
  );

  return { confirmar, abrir, elementos };
}

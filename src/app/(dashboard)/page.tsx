"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarPlus, ChevronDown } from "lucide-react";

import { useUsuario } from "@/components/providers/usuario-provider";
import { LinhaLancamento } from "@/components/transacoes/linha-lancamento";
import { SheetGerarProjecao } from "@/components/transacoes/sheet-gerar-projecao";
import { useSheetsLancamento } from "@/components/transacoes/sheets-lancamento";
import {
  totaisDoResumo,
  totaisDosLancamentos,
  type TotaisMes,
} from "@/components/transacoes/totais-mes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Destaque, NumeroResumo } from "@/components/ui/card";
import { BannerOffline, Esqueleto, EstadoErro, EstadoVazio } from "@/components/ui/estados";
import { CabecalhoGrupo, CartaoLista } from "@/components/ui/lista";
import { useResumoDashboard } from "@/hooks/use-dashboard";
import { useLancamentosDoMes } from "@/hooks/use-lancamentos";
import {
  capitalizar,
  dataPorExtenso,
  formatarMilCompacto,
  formatarMoeda,
  mesCurto,
  mesAnoCompleto,
  nomeMes,
  saudacao,
} from "@/lib/formatacao";
import { agruparAgenda, type GrupoLancamentos, type Lancamento } from "@/lib/lancamentos";
import type { MesDashboard, PeriodoMes } from "@/lib/queries/dashboard";
import { cn, hojeSaoPaulo, mesAtualSaoPaulo } from "@/lib/utils";

/** "Outubro" no ano corrente; "Janeiro 2027" nos demais. */
function tituloAgenda(mes: string, mesAtual: string) {
  const nome = capitalizar(nomeMes(mes));
  return mes.slice(0, 4) === mesAtual.slice(0, 4) ? nome : `${nome} ${mes.slice(0, 4)}`;
}

interface MesFaixa {
  mes: string;
  periodo: PeriodoMes;
  semDados: boolean;
  totais: TotaisMes;
}

function periodoDe(mes: string, mesAtual: string): PeriodoMes {
  return mes === mesAtual ? "atual" : mes < mesAtual ? "passado" : "futuro";
}

/** Sem dados: passado sem nada confirmado; atual/futuro sem lançamentos (spec 033). */
function semDadosDosLancamentos(lancamentos: Lancamento[], periodo: PeriodoMes) {
  return periodo === "passado"
    ? !lancamentos.some((l) => l.transacao.pago)
    : lancamentos.length === 0;
}

/** Faixa horizontal de meses com a sobra compacta (spec 038, RF14). */
function FaixaMeses({
  meses,
  selecionado,
  onSelecionar,
}: {
  meses: MesFaixa[];
  selecionado: string;
  onSelecionar: (mes: string) => void;
}) {
  const faixaRef = useRef<HTMLDivElement>(null);
  const centralizado = useRef(false);
  const escala = Math.max(1, ...meses.filter((m) => !m.semDados).map((m) => Math.abs(m.totais.sobra)));

  // Centraliza o mês atual ao abrir; a faixa rola só dentro de si (RNF06).
  useEffect(() => {
    const faixa = faixaRef.current;
    const atual = faixa?.querySelector<HTMLElement>('[data-periodo="atual"]');
    if (!faixa || !atual || centralizado.current) return;
    centralizado.current = true;
    faixa.scrollLeft = atual.offsetLeft - faixa.clientWidth / 2 + atual.clientWidth / 2;
  }, [meses.length]);

  return (
    <div
      ref={faixaRef}
      className="relative -mx-4 flex gap-2 overflow-x-auto px-4 pb-3.5 pt-3 [scrollbar-width:none] min-[980px]:mx-0 min-[980px]:px-0"
    >
      {meses.map((m) => {
        const ativo = m.mes === selecionado;
        const sobra = m.totais.sobra;
        const altura = m.semDados ? 4 : Math.max(4, Math.round((Math.max(sobra, 0) / escala) * 28));
        return (
          <button
            key={m.mes}
            type="button"
            data-periodo={m.periodo}
            aria-pressed={ativo}
            aria-label={`${mesAnoCompleto(m.mes)}: ${m.semDados ? "sem projeção" : `sobra ${formatarMoeda(sobra)}`}`}
            onClick={() => onSelecionar(m.mes)}
            className={cn(
              "flex h-[88px] w-[62px] shrink-0 flex-col items-center justify-between rounded-[16px] border pb-[9px] pt-2 transition-colors duration-[200ms]",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
              ativo
                ? "border-surface-brand bg-surface-brand text-on-brand"
                : "border-border bg-surface-card text-text-1"
            )}
          >
            <span className="text-body-m leading-[18px] font-semibold">{capitalizar(mesCurto(m.mes))}</span>
            <span aria-hidden className="flex h-[30px] items-end">
              <span
                className={cn(
                  "w-[18px] rounded-t-[4px] rounded-b-[1px]",
                  m.semDados
                    ? "bg-transparent"
                    : ativo
                      ? "bg-brand-gold"
                      : sobra < 0
                        ? "bg-negative-fill"
                        : m.periodo === "passado"
                          ? "bg-accent"
                          : m.periodo === "atual"
                            ? "bg-surface-brand"
                            : "bg-border-strong"
                )}
                style={{ height: altura }}
              />
            </span>
            <span
              className={cn(
                "valor text-caption leading-[14px]",
                ativo ? "text-on-brand-2" : "text-text-3"
              )}
            >
              {m.semDados ? "—" : formatarMilCompacto(sobra)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Destaque do mês selecionado (spec 038, RF15; ADR-118 do PRD). */
function DestaqueMes({ mes }: { mes: MesFaixa }) {
  const { periodo, semDados, totais } = mes;
  const rotulo = semDados ? "Sem projeção" : periodo === "passado" ? "Sobrou" : "Vai sobrar";
  const badge =
    periodo === "atual"
      ? "Mês atual"
      : semDados
        ? "Sem projeção"
        : periodo === "passado"
          ? "Fechado"
          : "Previsto";
  const compacto = (valor: number) => (semDados ? "—" : formatarMilCompacto(valor));

  return (
    <Destaque className="py-[18px]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] leading-[18px] text-on-brand-2">{rotulo}</p>
          <p className="valor mt-0.5 font-serif text-[36px] leading-[42px] font-semibold">
            {semDados ? "—" : formatarMoeda(totais.sobra)}
          </p>
        </div>
        <Badge tom="marca" className="h-[26px] px-2.5">
          {badge}
        </Badge>
      </div>
      <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-white/15 pt-3.5">
        <NumeroResumo sobreMarca rotulo="Receita" valor={compacto(totais.receita)} />
        <NumeroResumo sobreMarca rotulo="Despesas" valor={compacto(totais.despesa)} />
        {periodo === "atual" ? (
          <NumeroResumo sobreMarca rotulo="A pagar" valor={compacto(totais.aPagar)} />
        ) : (
          <NumeroResumo sobreMarca rotulo="Dívidas" valor={compacto(totais.dividas)} />
        )}
      </div>
    </Destaque>
  );
}

function GrupoAgenda({
  grupo,
  hoje,
  aberto,
  onAlternar,
  onConfirmar,
  onAbrir,
}: {
  grupo: GrupoLancamentos;
  hoje: string;
  aberto: boolean;
  onAlternar: () => void;
  onConfirmar: (lancamento: Lancamento) => void;
  onAbrir: (lancamento: Lancamento) => void;
}) {
  const visivel = !grupo.recolhivel || aberto;
  return (
    <section className="flex flex-col">
      {grupo.recolhivel ? (
        <button
          type="button"
          aria-expanded={aberto}
          onClick={onAlternar}
          className="flex min-h-12 items-center justify-between px-1 pb-1 pt-2 text-[13px] font-semibold text-text-2 focus-visible:outline-2 focus-visible:outline-focus"
        >
          {grupo.titulo}
          <ChevronDown
            className={cn("size-[18px] transition-transform duration-[200ms]", aberto && "rotate-180")}
          />
        </button>
      ) : (
        <CabecalhoGrupo
          titulo={grupo.titulo}
          total={grupo.chave === "unico" ? undefined : grupo.total}
          tom={grupo.tom}
          className="pb-2 pt-3.5"
        />
      )}
      {visivel && grupo.lancamentos.length > 0 && (
        <CartaoLista>
          {grupo.lancamentos.map((lancamento) => (
            <LinhaLancamento
              key={lancamento.transacao.id}
              lancamento={lancamento}
              hoje={hoje}
              onConfirmar={onConfirmar}
              onAbrir={onAbrir}
            />
          ))}
        </CartaoLista>
      )}
    </section>
  );
}

/** Início — agenda do mês, variação B do protótipo (spec 038, RF13–RF18, ADR-003). */
export default function InicioPage() {
  const usuario = useUsuario();
  const mesAtual = mesAtualSaoPaulo();
  const hoje = hojeSaoPaulo();
  const [mes, setMes] = useState(mesAtual);
  const [pagasAbertas, setPagasAbertas] = useState(false);
  const [gerarAberto, setGerarAberto] = useState(false);

  const resumo = useResumoDashboard();
  const { lancamentos, isLoading, isError, refetch, atualizadoEm } = useLancamentosDoMes(mes);
  const sheets = useSheetsLancamento();

  // O mês selecionado usa os lançamentos em cache (refletem as ações
  // otimistas na hora — RF24); os demais, o resumo.
  const mesesFaixa: MesFaixa[] = (resumo.data?.meses ?? []).map((m: MesDashboard) => {
    if (m.mes_referencia === mes && lancamentos) {
      return {
        mes: m.mes_referencia,
        periodo: m.periodo,
        semDados: semDadosDosLancamentos(lancamentos, m.periodo),
        totais: totaisDosLancamentos(lancamentos, m.periodo),
      };
    }
    return {
      mes: m.mes_referencia,
      periodo: m.periodo,
      semDados: m.sem_dados,
      totais: totaisDoResumo(m),
    };
  });
  const selecionado = mesesFaixa.find((m) => m.mes === mes);
  const periodo = periodoDe(mes, mesAtual);
  const semProjecao = periodo === "futuro" && selecionado?.semDados === true;

  let grupos: GrupoLancamentos[] = [];
  if (lancamentos && periodo === "atual") {
    grupos = agruparAgenda(lancamentos, hoje);
  } else if (lancamentos && lancamentos.length > 0) {
    grupos = [
      {
        chave: "unico",
        titulo: periodo === "passado" ? "Pagas e recebidas" : "Previstas",
        tom: "neutro",
        lancamentos: [...lancamentos].sort(
          (a, b) => a.transacao.data.localeCompare(b.transacao.data) || a.nome.localeCompare(b.nome)
        ),
        total: 0,
      },
    ];
  }

  function selecionarMes(novo: string) {
    setMes(novo);
    setPagasAbertas(false);
  }

  return (
    <div className="flex flex-1 flex-col pb-8">
      <header className="flex items-end justify-between gap-3 px-1 pb-1 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <div className="min-w-0">
          <p className="truncate text-[13px] leading-[18px] text-text-3">
            {saudacao()}
            {usuario?.nome ? `, ${usuario.nome}` : ""} · {dataPorExtenso(hoje)}
          </p>
          <h1 className="mt-0.5 font-serif text-[28px] leading-[34px] font-semibold text-text-1">
            {tituloAgenda(mes, mesAtual)}
          </h1>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- asset estático 32x32, sem necessidade do pipeline de otimização do next/image */}
        <img src="/guardadinho-favicon.svg" alt="" width={32} height={32} className="mb-0.5 shrink-0" />
      </header>

      <BannerOffline atualizadoEm={atualizadoEm || undefined} />

      {resumo.isError ? (
        <div className="pt-3">
          <EstadoErro conteudo="o resumo dos meses" onTentarDeNovo={() => void resumo.refetch()} />
        </div>
      ) : resumo.isLoading || !selecionado ? (
        <div aria-label="Carregando" role="status" className="flex flex-col gap-3.5 pt-3">
          <div className="flex gap-2 overflow-hidden">
            {Array.from({ length: 6 }, (_, i) => (
              <Esqueleto key={i} className="h-[88px] w-[62px] shrink-0 rounded-[16px]" />
            ))}
          </div>
          <Esqueleto className="h-[156px] rounded-[20px]" />
        </div>
      ) : (
        <>
          <FaixaMeses meses={mesesFaixa} selecionado={mes} onSelecionar={selecionarMes} />
          <DestaqueMes mes={selecionado} />
        </>
      )}

      {periodo === "atual" && lancamentos && lancamentos.length > 0 && (
        <p className="mx-1 mt-4 text-[13px] leading-[18px] text-text-3">
          Toque no círculo para confirmar um pagamento.
        </p>
      )}

      {semProjecao && (
        <EstadoVazio
          icone={CalendarPlus}
          tracejado
          className="mt-4"
          titulo="Este mês ainda não tem projeção"
          descricao="Gere a projeção para ver contas, dívidas e quanto vai sobrar."
          acao={<Button onClick={() => setGerarAberto(true)}>Gerar projeção</Button>}
        />
      )}

      <div className="flex flex-col gap-1 pt-2">
        {isError ? (
          <div className="pt-2">
            <EstadoErro conteudo="os lançamentos do mês" onTentarDeNovo={() => void refetch()} />
          </div>
        ) : isLoading ? (
          <div role="status" aria-label="Carregando" className="flex flex-col gap-2 pt-3">
            <Esqueleto className="h-4 w-32 rounded-md" />
            <Esqueleto className="h-[272px]" />
          </div>
        ) : (
          grupos.map((grupo) => (
            <GrupoAgenda
              key={grupo.chave}
              grupo={grupo}
              hoje={hoje}
              aberto={pagasAbertas}
              onAlternar={() => setPagasAbertas((aberto) => !aberto)}
              onConfirmar={sheets.confirmar}
              onAbrir={sheets.abrir}
            />
          ))
        )}
      </div>

      <SheetGerarProjecao open={gerarAberto} onOpenChange={setGerarAberto} mesInicial={mes} />
      {sheets.elementos}
    </div>
  );
}

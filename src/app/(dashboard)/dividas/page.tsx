"use client";

import { useMemo, useState } from "react";
import { Landmark } from "lucide-react";

import { DividaFormDialog } from "@/components/dividas/divida-form-dialog";
import { SheetDetalheDivida } from "@/components/dividas/sheet-detalhe-divida";
import { SheetQuitarDivida } from "@/components/dividas/sheet-quitar-divida";
import { AppBar } from "@/components/ui/app-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BannerOffline, EstadoErro, EstadoVazio, EsqueletoLista } from "@/components/ui/estados";
import { Fab } from "@/components/ui/fab";
import { CartaoLista, LinhaLista } from "@/components/ui/lista";
import { BarraProgresso } from "@/components/ui/progresso";
import { useCategorias } from "@/hooks/use-categorias";
import { useDividas } from "@/hooks/use-dividas";
import { formatarMilCompacto, formatarMoeda, mesAnoCompleto } from "@/lib/formatacao";
import type { DividaComStatus } from "@/lib/queries/dividas";

function ResumoDividas({ dividas, todas }: { dividas: DividaComStatus[]; todas: DividaComStatus[] }) {
  const restante = dividas.reduce((soma, d) => soma + d.valor_restante, 0);
  const porMes = dividas.reduce((soma, d) => soma + d.valor_parcela, 0);
  // Mesmos indicadores do resumo do dashboard (spec 033, RF12/RF13): todas as
  // dívidas, inclusive pausadas e quitadas.
  const quitadas = todas.filter((d) => d.quitada).length;
  const jaPago = todas.reduce((soma, d) => soma + d.parcelas_pagas * d.valor_parcela, 0);

  return (
    <Card className="p-4">
      <p className="text-[13px] leading-[18px] text-text-3">Restam</p>
      <p className="valor mt-0.5 font-serif text-[32px] leading-[38px] font-semibold text-text-1">
        {formatarMoeda(restante)}
      </p>
      <p className="valor mt-0.5 text-body-m text-text-2">
        em {dividas.length} {dividas.length === 1 ? "dívida" : "dívidas"} · {formatarMoeda(porMes)} por
        mês
      </p>
      <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-divider pt-3.5">
        <div>
          <p className="text-caption text-text-3">Quitadas</p>
          <p className="valor mt-0.5 text-body-l font-semibold text-text-1">{quitadas}</p>
        </div>
        <div>
          <p className="text-caption text-text-3">Já pago em parcelas</p>
          <p
            className="valor mt-0.5 text-body-l font-semibold text-text-1"
            title={formatarMoeda(jaPago)}
          >
            R$ {formatarMilCompacto(jaPago)}
          </p>
        </div>
      </div>
    </Card>
  );
}

function LinhaDivida({ divida, onAbrir }: { divida: DividaComStatus; onAbrir: () => void }) {
  return (
    <LinhaLista
      titulo={divida.nome}
      badge={divida.essencial ? <Badge tom="essencial">Essencial</Badge> : undefined}
      meta={`Quita em ${mesAnoCompleto(divida.data_quitacao_projetada)} · restam ${formatarMoeda(divida.valor_restante)}`}
      fim={
        <div className="shrink-0 text-right">
          <p className="valor text-body-l font-semibold text-text-1">
            {formatarMoeda(divida.valor_parcela)}
          </p>
          <p className="mt-0.5 text-caption text-text-3">por mês</p>
        </div>
      }
      rodape={
        <div className="flex w-full items-center gap-2.5">
          <BarraProgresso
            valor={divida.parcelas_pagas}
            total={divida.quantidade_parcelas}
            rotulo={`Parcelas pagas de ${divida.nome}`}
          />
          <span className="valor text-caption text-text-3">
            {divida.parcelas_pagas}/{divida.quantidade_parcelas}
          </span>
        </div>
      }
      onClick={onAbrir}
      className="py-2"
    />
  );
}

export default function DividasPage() {
  const { data, isLoading, isError, refetch, dataUpdatedAt } = useDividas();
  const { data: categorias } = useCategorias();
  // Pausadas e quitadas vivem em /arquivo (RF02, spec 028).
  const dividas = useMemo(
    () => data?.filter((divida) => divida.ativo && !divida.quitada),
    [data]
  );
  const nomeCategoriaPorId = useMemo(
    () => new Map(categorias?.map((categoria) => [categoria.id, categoria.nome])),
    [categorias]
  );

  const [formAberto, setFormAberto] = useState(false);
  const [dividaEmEdicao, setDividaEmEdicao] = useState<DividaComStatus | null>(null);
  const [detalheId, setDetalheId] = useState<string | null>(null);
  const [detalheAberto, setDetalheAberto] = useState(false);
  const [dividaParaQuitar, setDividaParaQuitar] = useState<DividaComStatus | null>(null);
  const [quitarAberto, setQuitarAberto] = useState(false);

  // O detalhe lê do cache para refletir o switch "Essencial" na hora.
  const dividaDetalhe = data?.find((divida) => divida.id === detalheId) ?? null;

  function abrirNova() {
    setDividaEmEdicao(null);
    setFormAberto(true);
  }

  function abrirDetalhe(divida: DividaComStatus) {
    setDetalheId(divida.id);
    setDetalheAberto(true);
  }

  function abrirEdicao(divida: DividaComStatus) {
    setDetalheAberto(false);
    setDividaEmEdicao(divida);
    setFormAberto(true);
  }

  function abrirQuitar(divida: DividaComStatus) {
    setDetalheAberto(false);
    setDividaParaQuitar(divida);
    setQuitarAberto(true);
  }

  return (
    <div className="flex flex-1 flex-col">
      <AppBar titulo="Dívidas" />

      <div className="flex flex-col gap-4 pb-28 pt-2">
        <BannerOffline atualizadoEm={dataUpdatedAt || undefined} />

        {isLoading && <EsqueletoLista linhas={3} />}

        {isError && !data && (
          <EstadoErro conteudo="as dívidas" onTentarDeNovo={() => void refetch()} />
        )}

        {data && dividas && dividas.length === 0 && (
          <EstadoVazio
            icone={Landmark}
            titulo="Nenhuma dívida em aberto"
            descricao="Quitadas e pausadas ficam no Arquivo."
            acao={<Button onClick={abrirNova}>Nova dívida</Button>}
          />
        )}

        {data && dividas && dividas.length > 0 && (
          <>
            <ResumoDividas dividas={dividas} todas={data} />
            <CartaoLista>
              {dividas.map((divida) => (
                <LinhaDivida key={divida.id} divida={divida} onAbrir={() => abrirDetalhe(divida)} />
              ))}
            </CartaoLista>
            <p className="px-1 text-[13px] leading-[18px] text-text-3">
              Toque numa dívida para quitar antes, editar ou pausar. Quitadas e pausadas ficam
              no Arquivo.
            </p>
          </>
        )}
      </div>

      <Fab rotulo="Nova dívida" onClick={abrirNova} />

      <SheetDetalheDivida
        divida={dividaDetalhe}
        nomeCategoria={
          dividaDetalhe ? (nomeCategoriaPorId.get(dividaDetalhe.categoria_id) ?? "—") : "—"
        }
        open={detalheAberto}
        onOpenChange={setDetalheAberto}
        onQuitar={abrirQuitar}
        onEditar={abrirEdicao}
      />

      <SheetQuitarDivida
        divida={dividaParaQuitar}
        open={quitarAberto}
        onOpenChange={setQuitarAberto}
      />

      <DividaFormDialog open={formAberto} onOpenChange={setFormAberto} divida={dividaEmEdicao} />
    </div>
  );
}

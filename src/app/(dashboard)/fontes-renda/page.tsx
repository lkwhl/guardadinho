"use client";

import { useMemo, useState } from "react";
import { Wallet } from "lucide-react";

import { FonteRendaFormDialog } from "@/components/fontes-renda/fonte-renda-form-dialog";
import {
  SIGLA_FONTE,
  SheetDetalheFonte,
  valorDaFonte,
} from "@/components/fontes-renda/sheet-detalhe-fonte";
import { AppBar } from "@/components/ui/app-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BannerOffline, EstadoErro, EstadoVazio, EsqueletoLista } from "@/components/ui/estados";
import { Fab } from "@/components/ui/fab";
import { CartaoLista, LinhaLista, TileSigla, ValorLinha } from "@/components/ui/lista";
import { useCategorias } from "@/hooks/use-categorias";
import { useFontesRenda } from "@/hooks/use-fontes-renda";
import { formatarMoeda } from "@/lib/formatacao";
import type { IncomeSource } from "@/lib/schemas/fonte-renda.schema";

export default function FontesRendaPage() {
  const { data, isLoading, isError, refetch, dataUpdatedAt } = useFontesRenda();
  const { data: categorias } = useCategorias();
  // Pausadas vivem em /arquivo (RF01, spec 028).
  const fontes = useMemo(() => data?.filter((fonte) => fonte.ativo), [data]);
  const nomeCategoriaPorId = useMemo(
    () => new Map(categorias?.map((categoria) => [categoria.id, categoria.nome])),
    [categorias]
  );

  const [formAberto, setFormAberto] = useState(false);
  const [fonteEmEdicao, setFonteEmEdicao] = useState<IncomeSource | null>(null);
  const [detalheId, setDetalheId] = useState<string | null>(null);
  const [detalheAberto, setDetalheAberto] = useState(false);

  const fonteDetalhe = data?.find((fonte) => fonte.id === detalheId) ?? null;
  // Valor informado em cada fonte, sem impostos calculados (ADR-121/122 do PRD).
  const total = fontes?.reduce((soma, fonte) => soma + (valorDaFonte(fonte) ?? 0), 0) ?? 0;

  function abrirNova() {
    setFonteEmEdicao(null);
    setFormAberto(true);
  }

  function abrirDetalhe(fonte: IncomeSource) {
    setDetalheId(fonte.id);
    setDetalheAberto(true);
  }

  function abrirEdicao(fonte: IncomeSource) {
    setDetalheAberto(false);
    setFonteEmEdicao(fonte);
    setFormAberto(true);
  }

  return (
    <div className="flex flex-1 flex-col">
      <AppBar titulo="Fontes de renda" />

      <div className="flex flex-col gap-3.5 pb-28 pt-2">
        <BannerOffline atualizadoEm={dataUpdatedAt || undefined} />

        {isLoading && <EsqueletoLista linhas={2} />}

        {isError && !data && (
          <EstadoErro conteudo="as fontes de renda" onTentarDeNovo={() => void refetch()} />
        )}

        {fontes && fontes.length === 0 && (
          <EstadoVazio
            icone={Wallet}
            titulo="Nenhuma fonte de renda ativa"
            descricao="Salário, nota fiscal, aluguel recebido. Pausadas ficam no Arquivo."
            acao={<Button onClick={abrirNova}>Nova fonte</Button>}
          />
        )}

        {fontes && fontes.length > 0 && (
          <>
            <Card className="p-4">
              <p className="text-[13px] leading-[18px] text-text-3">Renda por mês</p>
              <p className="valor mt-0.5 font-serif text-[32px] leading-[38px] font-semibold text-positive">
                {formatarMoeda(total)}
              </p>
              <p className="mt-0.5 text-body-m text-text-2">
                {fontes.length} {fontes.length === 1 ? "fonte ativa" : "fontes ativas"}
              </p>
            </Card>

            <CartaoLista>
              {fontes.map((fonte) => {
                const valor = valorDaFonte(fonte);
                return (
                  <LinhaLista
                    key={fonte.id}
                    inicio={<TileSigla sigla={SIGLA_FONTE[fonte.tipo]} />}
                    titulo={fonte.nome}
                    meta={`Todo dia ${fonte.dia_recebimento}${fonte.tipo_valor === "variavel" ? " · variável" : ""}`}
                    fim={
                      valor !== null ? (
                        <ValorLinha valor={valor} tom="positivo" />
                      ) : (
                        <span className="shrink-0 text-right text-[13px] leading-[18px] text-text-3">
                          pela média
                        </span>
                      )
                    }
                    onClick={() => abrirDetalhe(fonte)}
                    className="min-h-[72px]"
                  />
                );
              })}
            </CartaoLista>
            <p className="px-1 text-[13px] leading-[18px] text-text-3">
              Toque numa fonte para ver detalhes, editar ou pausar.
            </p>
          </>
        )}
      </div>

      <Fab rotulo="Nova fonte" onClick={abrirNova} />

      <SheetDetalheFonte
        fonte={fonteDetalhe}
        nomeCategoria={
          fonteDetalhe ? (nomeCategoriaPorId.get(fonteDetalhe.categoria_id) ?? "—") : "—"
        }
        open={detalheAberto}
        onOpenChange={setDetalheAberto}
        onEditar={abrirEdicao}
      />

      <FonteRendaFormDialog
        open={formAberto}
        onOpenChange={setFormAberto}
        fonteRenda={fonteEmEdicao}
      />
    </div>
  );
}

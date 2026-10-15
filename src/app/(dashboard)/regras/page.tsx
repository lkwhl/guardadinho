"use client";

import { useMemo, useState } from "react";
import { Repeat } from "lucide-react";

import { RegraFormDialog } from "@/components/regras/regra-form-dialog";
import { SheetDetalheRegra } from "@/components/regras/sheet-detalhe-regra";
import { SUFIXO_ORIGEM, valorDaRegra, type ValorRegra } from "@/components/regras/valor-regra";
import { AppBar } from "@/components/ui/app-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BannerOffline, EstadoErro, EstadoVazio, EsqueletoLista } from "@/components/ui/estados";
import { Fab } from "@/components/ui/fab";
import { CartaoLista, LinhaLista, TileDia, ValorLinha } from "@/components/ui/lista";
import { Segmentado } from "@/components/ui/segmentado";
import { useCategorias } from "@/hooks/use-categorias";
import { useRegras } from "@/hooks/use-regras";
import { useTransacoesPorMes } from "@/hooks/use-transacoes";
import { formatarMoeda } from "@/lib/formatacao";
import type { RecurringRule } from "@/lib/schemas/regra.schema";
import { mesAtualSaoPaulo } from "@/lib/utils";

type Filtro = "todas" | "fixas" | "variaveis";

const FILTROS: { valor: Filtro; rotulo: string }[] = [
  { valor: "todas", rotulo: "Todas" },
  { valor: "fixas", rotulo: "Fixas" },
  { valor: "variaveis", rotulo: "Variáveis" },
];

export default function RegrasPage() {
  const { data, isLoading, isError, refetch, dataUpdatedAt } = useRegras();
  const { data: categorias } = useCategorias();
  // Estimativa das variáveis = valor projetado no mês atual (ver valorDaRegra).
  const { data: transacoesDoMes } = useTransacoesPorMes(mesAtualSaoPaulo());

  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [formAberto, setFormAberto] = useState(false);
  const [regraEmEdicao, setRegraEmEdicao] = useState<RecurringRule | null>(null);
  const [detalheId, setDetalheId] = useState<string | null>(null);
  const [detalheAberto, setDetalheAberto] = useState(false);

  const nomeCategoriaPorId = useMemo(
    () => new Map(categorias?.map((categoria) => [categoria.id, categoria.nome])),
    [categorias]
  );

  // Pausadas vivem em /arquivo (RF01, spec 028).
  const ativas = useMemo(() => data?.filter((regra) => regra.ativo), [data]);
  const valores = useMemo(
    () => new Map(ativas?.map((regra) => [regra.id, valorDaRegra(regra, transacoesDoMes)])),
    [ativas, transacoesDoMes]
  );

  const filtradas = ativas?.filter(
    (regra) =>
      filtro === "todas" ||
      (filtro === "fixas" ? regra.tipo_valor === "fixo" : regra.tipo_valor === "variavel")
  );
  const total = [...valores.values()].reduce((soma, v) => soma + (v.valor ?? 0), 0);
  const variaveis = ativas?.filter((regra) => regra.tipo_valor === "variavel").length ?? 0;

  const regraDetalhe = data?.find((regra) => regra.id === detalheId) ?? null;
  const valorDetalhe: ValorRegra | null = regraDetalhe
    ? (valores.get(regraDetalhe.id) ?? valorDaRegra(regraDetalhe, transacoesDoMes))
    : null;

  function abrirNova() {
    setRegraEmEdicao(null);
    setFormAberto(true);
  }

  function abrirDetalhe(regra: RecurringRule) {
    setDetalheId(regra.id);
    setDetalheAberto(true);
  }

  function abrirEdicao(regra: RecurringRule) {
    setDetalheAberto(false);
    setRegraEmEdicao(regra);
    setFormAberto(true);
  }

  return (
    <div className="flex flex-1 flex-col">
      <AppBar titulo="Contas recorrentes" />

      <div className="flex flex-col gap-3.5 pb-28 pt-2">
        <BannerOffline atualizadoEm={dataUpdatedAt || undefined} />

        {isLoading && <EsqueletoLista linhas={6} />}

        {isError && !data && (
          <EstadoErro conteudo="as contas recorrentes" onTentarDeNovo={() => void refetch()} />
        )}

        {ativas && ativas.length === 0 && (
          <EstadoVazio
            icone={Repeat}
            titulo="Nenhuma conta recorrente ativa"
            descricao="Água, luz, internet — o que se repete todo mês. Pausadas ficam no Arquivo."
            acao={<Button onClick={abrirNova}>Nova conta</Button>}
          />
        )}

        {ativas && ativas.length > 0 && filtradas && (
          <>
            <Card className="p-4">
              <p className="text-[13px] leading-[18px] text-text-3">Por mês, em média</p>
              <p className="valor mt-0.5 font-serif text-[32px] leading-[38px] font-semibold text-text-1">
                {formatarMoeda(total)}
              </p>
              <p className="mt-0.5 text-body-m text-text-2">
                {ativas.length} {ativas.length === 1 ? "conta" : "contas"}
                {variaveis > 0 &&
                  ` · ${variaveis} ${variaveis === 1 ? "variável estimada" : "variáveis estimadas"} pela média`}
              </p>
            </Card>

            <Segmentado rotulo="Tipo de conta" opcoes={FILTROS} valor={filtro} onChange={setFiltro} />

            {filtradas.length === 0 ? (
              <EstadoVazio
                titulo={filtro === "fixas" ? "Nenhuma conta fixa" : "Nenhuma conta variável"}
                tracejado
              />
            ) : (
              <CartaoLista>
                {filtradas.map((regra) => {
                  const valor = valores.get(regra.id) ?? valorDaRegra(regra, transacoesDoMes);
                  const categoria = nomeCategoriaPorId.get(regra.categoria_id) ?? "Sem categoria";
                  return (
                    <LinhaLista
                      key={regra.id}
                      inicio={<TileDia dia={regra.dia_vencimento} />}
                      titulo={regra.nome}
                      badge={regra.essencial ? <Badge tom="essencial">Essencial</Badge> : undefined}
                      meta={`${categoria} · ${SUFIXO_ORIGEM[valor.origem]}`}
                      fim={
                        valor.valor !== null ? (
                          <ValorLinha
                            valor={valor.valor}
                            prefixo={regra.tipo_valor === "variavel" ? "≈ " : undefined}
                          />
                        ) : (
                          <span className="shrink-0 text-body-m text-text-3">—</span>
                        )
                      }
                      onClick={() => abrirDetalhe(regra)}
                    />
                  );
                })}
              </CartaoLista>
            )}
          </>
        )}
      </div>

      <Fab rotulo="Nova conta" onClick={abrirNova} />

      <SheetDetalheRegra
        regra={regraDetalhe}
        valor={valorDetalhe}
        nomeCategoria={
          regraDetalhe ? (nomeCategoriaPorId.get(regraDetalhe.categoria_id) ?? "—") : "—"
        }
        open={detalheAberto}
        onOpenChange={setDetalheAberto}
        onEditar={abrirEdicao}
      />

      <RegraFormDialog open={formAberto} onOpenChange={setFormAberto} regra={regraEmEdicao} />
    </div>
  );
}

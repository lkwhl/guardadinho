"use client";

import { useMemo, useState } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { Archive } from "lucide-react";

import { AppBar } from "@/components/ui/app-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BannerOffline, EsqueletoLista, EstadoErro, EstadoVazio } from "@/components/ui/estados";
import { CartaoLista, LinhaLista } from "@/components/ui/lista";
import { Segmentado } from "@/components/ui/segmentado";
import { useAcaoDesfazivel } from "@/hooks/use-acao-desfazivel";
import { useCategorias } from "@/hooks/use-categorias";
import { dividasKeys, useAtualizarDivida, useDividas } from "@/hooks/use-dividas";
import {
  fontesRendaKeys,
  useAtualizarFonteRenda,
  useFontesRenda,
} from "@/hooks/use-fontes-renda";
import { regrasKeys, useAtualizarRegra, useRegras } from "@/hooks/use-regras";
import { formatarMoeda } from "@/lib/formatacao";

type Aba = "dividas" | "regras" | "fontes";

const DESTINO: Record<Aba, string> = {
  dividas: "Dívidas",
  regras: "Recorrentes",
  fontes: "Fontes de renda",
};

const VAZIO: Record<Aba, string> = {
  dividas: "Nenhuma dívida pausada ou quitada.",
  regras: "Nenhuma conta recorrente pausada.",
  fontes: "Nenhuma fonte de renda pausada.",
};

interface LinhaArquivo {
  id: string;
  nome: string;
  categoria_id: string;
  detalhe: string;
  quitada: boolean;
  /** `null` = sem controle de reativação (dívida quitada, spec 028 RF06). */
  reativar: (() => void) | null;
}

/** Marca o item como ativo no cache de uma lista (reativação otimista). */
function ativarNoCache(queryClient: QueryClient, chave: readonly string[], id: string) {
  queryClient.setQueryData<{ id: string; ativo: boolean }[]>(chave, (lista) =>
    lista?.map((item) => (item.id === id ? { ...item, ativo: true } : item))
  );
}

/**
 * Arquivo (spec 038, RF53; spec 028): o que foi pausado (regras, fontes,
 * dívidas) ou quitado (dívidas). Reativar é desfazível (RF24–RF26) e usa as
 * mesmas mutations das telas de origem.
 */
export default function ArquivoPage() {
  const regras = useRegras();
  const fontes = useFontesRenda();
  const dividas = useDividas();
  const { data: categorias } = useCategorias();
  const atualizarRegra = useAtualizarRegra();
  const atualizarFonte = useAtualizarFonteRenda();
  const atualizarDivida = useAtualizarDivida();
  const agendar = useAcaoDesfazivel();
  const [aba, setAba] = useState<Aba>("dividas");

  const nomeCategoriaPorId = useMemo(
    () => new Map(categorias?.map((c) => [c.id, c.nome])),
    [categorias]
  );

  function agendarReativacao(
    tipo: Aba,
    chave: readonly string[],
    id: string,
    nome: string,
    executar: () => Promise<unknown>
  ) {
    agendar({
      mensagem: `“${nome}” voltou para ${DESTINO[tipo]}`,
      chaves: [chave],
      aplicar: (queryClient) => ativarNoCache(queryClient, chave, id),
      executar,
      mensagemErro: "Não deu para reativar. Tente de novo.",
    });
  }

  const linhasRegras: LinhaArquivo[] = (regras.data ?? [])
    .filter((r) => !r.ativo)
    .map((r) => ({
      id: r.id,
      nome: r.nome,
      categoria_id: r.categoria_id,
      detalhe:
        r.valor_fixo !== null
          ? `${formatarMoeda(r.valor_fixo)} · dia ${r.dia_vencimento}`
          : `estimado pela média · dia ${r.dia_vencimento}`,
      quitada: false,
      reativar: () =>
        agendarReativacao("regras", regrasKeys.all, r.id, r.nome, () =>
          atualizarRegra.mutateAsync({
            id: r.id,
            input: {
              categoria_id: r.categoria_id,
              nome: r.nome,
              tipo_valor: r.tipo_valor,
              valor_fixo: r.valor_fixo,
              valor_estimado: r.valor_estimado,
              dia_vencimento: r.dia_vencimento,
              frequencia: r.frequencia,
              data_inicio: r.data_inicio,
              data_fim: r.data_fim,
              ativo: true,
            },
          })
        ),
    }));

  const linhasFontes: LinhaArquivo[] = (fontes.data ?? [])
    .filter((f) => !f.ativo)
    .map((f) => ({
      id: f.id,
      nome: f.nome,
      categoria_id: f.categoria_id,
      detalhe:
        f.valor_bruto !== null
          ? formatarMoeda(f.valor_bruto)
          : f.valor_liquido !== null
            ? formatarMoeda(f.valor_liquido)
            : "estimado pela média",
      quitada: false,
      reativar: () =>
        agendarReativacao("fontes", fontesRendaKeys.all, f.id, f.nome, () =>
          atualizarFonte.mutateAsync({
            id: f.id,
            input: {
              nome: f.nome,
              categoria_id: f.categoria_id,
              tipo: f.tipo,
              tipo_valor: f.tipo_valor,
              valor_bruto: f.valor_bruto,
              valor_liquido: f.valor_liquido,
              dia_recebimento: f.dia_recebimento,
              ativo: true,
            },
          })
        ),
    }));

  const linhasDividas: LinhaArquivo[] = (dividas.data ?? [])
    .filter((d) => !d.ativo || d.quitada)
    .map((d) => ({
      id: d.id,
      nome: d.nome,
      categoria_id: d.categoria_id,
      detalhe: `${d.parcelas_pagas}/${d.quantidade_parcelas} parcelas · ${formatarMoeda(d.valor_parcela)}`,
      quitada: d.quitada,
      reativar: d.quitada
        ? null
        : () =>
            agendarReativacao("dividas", dividasKeys.all, d.id, d.nome, () =>
              atualizarDivida.mutateAsync({
                id: d.id,
                input: {
                  categoria_id: d.categoria_id,
                  nome: d.nome,
                  valor_parcela: d.valor_parcela,
                  quantidade_parcelas: d.quantidade_parcelas,
                  dia_vencimento: d.dia_vencimento,
                  data_inicio: d.data_inicio,
                  ativo: true,
                  // Inalteradas: reativar não recalcula parcelas (spec 032).
                  parcelas_pagas: d.parcelas_pagas,
                },
              })
            ),
    }));

  const linhasPorAba: Record<Aba, LinhaArquivo[]> = {
    dividas: linhasDividas,
    regras: linhasRegras,
    fontes: linhasFontes,
  };
  const linhas = linhasPorAba[aba];

  const isLoading = regras.isLoading || fontes.isLoading || dividas.isLoading;
  const isError = regras.isError || fontes.isError || dividas.isError;
  const atualizadoEm = Math.min(
    regras.dataUpdatedAt || Infinity,
    fontes.dataUpdatedAt || Infinity,
    dividas.dataUpdatedAt || Infinity
  );

  function tentarDeNovo() {
    void regras.refetch();
    void fontes.refetch();
    void dividas.refetch();
  }

  return (
    <div className="flex flex-1 flex-col">
      <AppBar titulo="Arquivo" />

      <div className="flex flex-col gap-4 pt-2">
        <BannerOffline atualizadoEm={Number.isFinite(atualizadoEm) ? atualizadoEm : undefined} />

        <Segmentado
          rotulo="Tipo de item arquivado"
          opcoes={(["dividas", "regras", "fontes"] as const).map((valor) => ({
            valor,
            rotulo: { dividas: "Dívidas", regras: "Recorrentes", fontes: "Fontes" }[valor],
          }))}
          valor={aba}
          onChange={setAba}
        />

        {isLoading && <EsqueletoLista linhas={3} />}

        {isError && <EstadoErro conteudo="o arquivo" onTentarDeNovo={tentarDeNovo} />}

        {!isLoading && !isError && linhas.length === 0 && (
          <EstadoVazio
            icone={Archive}
            titulo={VAZIO[aba]}
            descricao="Itens pausados nas outras telas aparecem aqui e podem ser reativados."
          />
        )}

        {!isLoading && !isError && linhas.length > 0 && (
          <CartaoLista>
            {linhas.map((linha) => (
              <LinhaLista
                key={linha.id}
                titulo={linha.nome}
                apagado
                badge={
                  linha.quitada ? (
                    <Badge tom="pago">Quitada</Badge>
                  ) : (
                    <Badge tom="neutro">Pausada</Badge>
                  )
                }
                meta={`${nomeCategoriaPorId.get(linha.categoria_id) ?? "Sem categoria"} · ${linha.detalhe}`}
                fim={
                  linha.reativar && (
                    <Button
                      variant="tonal"
                      size="sm"
                      onClick={linha.reativar}
                      aria-label={`Reativar ${linha.nome}`}
                    >
                      Reativar
                    </Button>
                  )
                }
              />
            ))}
          </CartaoLista>
        )}
      </div>
    </div>
  );
}

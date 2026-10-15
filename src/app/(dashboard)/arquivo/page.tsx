"use client";

import { useMemo } from "react";
import { toast } from "sonner";

import { CardLista, ListaCards } from "@/components/ui/lista-cards";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCategorias } from "@/hooks/use-categorias";
import { useAtualizarDivida, useDividas } from "@/hooks/use-dividas";
import { useAtualizarFonteRenda, useFontesRenda } from "@/hooks/use-fontes-renda";
import { useAtualizarRegra, useRegras } from "@/hooks/use-regras";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

interface LinhaArquivo {
  id: string;
  nome: string;
  categoria_id: string;
  detalhe: string;
  /** `null` = sem controle de reativação (dívida quitada, RF06). */
  reativar: (() => void) | null;
}

function SecaoArquivo({
  titulo,
  linhas,
  pendente,
  nomeCategoriaPorId,
}: {
  titulo: string;
  linhas: LinhaArquivo[];
  pendente: boolean;
  nomeCategoriaPorId: Map<string, string>;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-ink">{titulo}</h2>
      {linhas.length === 0 ? (
        <p className="text-sm text-ink-muted-text">Nada arquivado aqui.</p>
      ) : (
        <>
          <div className="hidden min-[980px]:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Detalhe</TableHead>
                  <TableHead>Reativar</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {linhas.map((linha) => (
                  <TableRow key={linha.id}>
                    <TableCell>{linha.nome}</TableCell>
                    <TableCell>{nomeCategoriaPorId.get(linha.categoria_id) ?? "—"}</TableCell>
                    <TableCell>{linha.detalhe}</TableCell>
                    <TableCell>
                      {linha.reativar ? (
                        <Switch
                          checked={false}
                          onCheckedChange={linha.reativar}
                          aria-label={`Reativar ${linha.nome}`}
                          disabled={pendente}
                        />
                      ) : (
                        <span className="inline-block rounded-full bg-accent-soft-bg px-2.5 py-0.5 text-xs font-semibold text-accent-soft-text">
                          Quitada
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ListaCards>
            {linhas.map((linha) => (
              <CardLista
                key={linha.id}
                titulo={linha.nome}
                subtitulo={nomeCategoriaPorId.get(linha.categoria_id) ?? "—"}
                campos={[{ rotulo: "Detalhe", valor: linha.detalhe }]}
                acoes={
                  linha.reativar ? (
                    <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
                      <Switch
                        checked={false}
                        onCheckedChange={linha.reativar}
                        aria-label={`Reativar ${linha.nome}`}
                        disabled={pendente}
                      />
                      Reativar
                    </label>
                  ) : (
                    <span className="inline-block rounded-full bg-accent-soft-bg px-2.5 py-0.5 text-xs font-semibold text-accent-soft-text">
                      Quitada
                    </span>
                  )
                }
              />
            ))}
          </ListaCards>
        </>
      )}
    </section>
  );
}

/**
 * Tudo que foi inativado (regras, fontes, dívidas) ou quitado (dívidas), fora
 * das telas principais (spec 028). Reativar usa as mesmas mutations do switch
 * das tabelas originais — o cache invalidado atualiza as duas telas de uma vez.
 */
export default function ArquivoPage() {
  const regras = useRegras();
  const fontes = useFontesRenda();
  const dividas = useDividas();
  const { data: categorias } = useCategorias();
  const atualizarRegra = useAtualizarRegra();
  const atualizarFonte = useAtualizarFonteRenda();
  const atualizarDivida = useAtualizarDivida();

  const nomeCategoriaPorId = useMemo(
    () => new Map(categorias?.map((c) => [c.id, c.nome])),
    [categorias]
  );

  const onError = (error: Error) => toast.error(error.message);

  const linhasRegras: LinhaArquivo[] = (regras.data ?? [])
    .filter((r) => !r.ativo)
    .map((r) => ({
      id: r.id,
      nome: r.nome,
      categoria_id: r.categoria_id,
      detalhe: r.valor_fixo !== null ? formatterMoeda.format(r.valor_fixo) : "Estimado pela média",
      reativar: () =>
        atualizarRegra.mutate(
          {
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
          },
          { onError }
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
          ? formatterMoeda.format(f.valor_bruto)
          : f.valor_liquido !== null
            ? formatterMoeda.format(f.valor_liquido)
            : "Estimado pela média",
      reativar: () =>
        atualizarFonte.mutate(
          {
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
          },
          { onError }
        ),
    }));

  const linhasDividas: LinhaArquivo[] = (dividas.data ?? [])
    .filter((d) => !d.ativo || d.quitada)
    .map((d) => ({
      id: d.id,
      nome: d.nome,
      categoria_id: d.categoria_id,
      detalhe: `${d.parcelas_pagas}/${d.quantidade_parcelas} parcelas · ${formatterMoeda.format(d.valor_parcela)}`,
      reativar: d.quitada
        ? null
        : () =>
            atualizarDivida.mutate(
              {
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
              },
              { onError }
            ),
    }));

  const isLoading = regras.isLoading || fontes.isLoading || dividas.isLoading;
  const isError = regras.isError || fontes.isError || dividas.isError;

  return (
    <div className="flex flex-1 flex-col gap-8">
      <h1 className="font-serif text-[26px] font-semibold text-ink">Arquivo</h1>

      {isLoading && <p className="text-sm text-ink-muted-text">Carregando arquivo...</p>}
      {isError && (
        <p className="text-sm text-destructive">
          Não foi possível carregar o arquivo. Tente novamente.
        </p>
      )}

      {!isLoading && !isError && (
        <>
          <SecaoArquivo
            titulo="Regras recorrentes inativas"
            linhas={linhasRegras}
            pendente={atualizarRegra.isPending}
            nomeCategoriaPorId={nomeCategoriaPorId}
          />
          <SecaoArquivo
            titulo="Fontes de renda inativas"
            linhas={linhasFontes}
            pendente={atualizarFonte.isPending}
            nomeCategoriaPorId={nomeCategoriaPorId}
          />
          <SecaoArquivo
            titulo="Dívidas inativas ou quitadas"
            linhas={linhasDividas}
            pendente={atualizarDivida.isPending}
            nomeCategoriaPorId={nomeCategoriaPorId}
          />
        </>
      )}
    </div>
  );
}

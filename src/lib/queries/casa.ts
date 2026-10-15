import { listarCategorias } from "@/lib/queries/categorias";
import { listarDividasComStatus } from "@/lib/queries/dividas";
import type { DespesaCategoria } from "@/lib/queries/projecao";
import { listarRegras } from "@/lib/queries/regras";
import type { RecurringRule } from "@/lib/schemas/regra.schema";
import { createClient } from "@/lib/supabase/server";
import { gerarMesesReferencia, mesAtualSaoPaulo } from "@/lib/utils";

/** Meses seguintes ao atual somados no total da Casa (spec 036, RF06). */
const MESES_FUTUROS = 12;

export type OrigemTransacaoCasa = "regra" | "divida" | "avulsa";

export interface RegraCasa extends RecurringRule {
  categoria_nome: string;
  /** `valor_fixo` (fixa) ou `valor_estimado` (variável, pode faltar). */
  valor: number | null;
}

export interface TransacaoCasa {
  id: string;
  categoria_id: string;
  categoria_nome: string;
  data: string;
  /** Nome exibido: regra, dívida ou descrição da avulsa. */
  nome: string | null;
  descricao: string | null;
  valor: number;
  origem: OrigemTransacaoCasa;
  pago: boolean;
  /** Só avulsa a pagar pode ser editada/excluída (RF12–RF14). */
  editavel: boolean;
}

export interface DividaCasa {
  id: string;
  nome: string;
  categoria_nome: string;
  parcelas_pagas: number;
  quantidade_parcelas: number;
  valor_parcela: number;
}

export interface ResumoCasa {
  mes: string;
  sem_categorias: boolean;
  regras: RegraCasa[];
  transacoes: TransacaoCasa[];
  dividas: DividaCasa[];
  totais: {
    mes: { pago: number; a_pagar: number; total: number };
    proximos_12: number;
    primeiro_mes: string;
    ultimo_mes: string;
    distribuicao_12: DespesaCategoria[];
  };
}

interface LinhaTransacao {
  id: string;
  categoria_id: string;
  recurring_rule_id: string | null;
  divida_id: string | null;
  data: string;
  mes_referencia: string;
  valor: number;
  pago: boolean;
  descricao: string | null;
}

async function buscarDespesasDasCategorias(
  categoriaIds: string[],
  mesInicial: string,
  mesFinal: string
): Promise<LinhaTransacao[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select(
      "id, categoria_id, recurring_rule_id, divida_id, data, mes_referencia, valor, pago, descricao"
    )
    .eq("tipo", "despesa")
    .in("categoria_id", categoriaIds)
    .gte("mes_referencia", mesInicial)
    .lte("mes_referencia", mesFinal)
    .order("data", { ascending: true });

  if (error) throw error;
  return (data ?? []) as LinhaTransacao[];
}

function somar(linhas: LinhaTransacao[]): number {
  return linhas.reduce((soma, linha) => soma + linha.valor, 0);
}

function distribuirPorCategoria(
  linhas: LinhaTransacao[],
  nomePorCategoria: Map<string, string>
): DespesaCategoria[] {
  const total = somar(linhas);
  const porCategoria = new Map<string, number>();
  for (const linha of linhas) {
    porCategoria.set(linha.categoria_id, (porCategoria.get(linha.categoria_id) ?? 0) + linha.valor);
  }

  return [...porCategoria.entries()]
    .map(([categoria_id, valor]) => ({
      categoria_id,
      categoria_nome: nomePorCategoria.get(categoria_id) ?? "Sem categoria",
      valor,
      percentual: total > 0 ? valor / total : 0,
    }))
    .sort((a, b) => b.valor - a.valor);
}

/**
 * Visão da Casa (spec 036, ADR-001): regras, transações e dívidas cujas
 * categorias têm subtipo `casa`, sem tabela própria. Total de 12 meses usa o
 * mesmo intervalo do dashboard (mês seguinte ao atual + 11, spec 033 RF04).
 */
export async function buscarResumoCasa(mes: string): Promise<ResumoCasa> {
  const mesAtual = mesAtualSaoPaulo();
  const mesesFuturos = gerarMesesReferencia(mesAtual, MESES_FUTUROS + 1).slice(1);
  const primeiroMes = mesesFuturos[0];
  const ultimoMes = mesesFuturos.at(-1)!;

  const categorias = (await listarCategorias()).filter(
    (categoria) => categoria.tipo === "despesa" && categoria.subtipo === "casa"
  );
  const vazio: ResumoCasa = {
    mes,
    sem_categorias: true,
    regras: [],
    transacoes: [],
    dividas: [],
    totais: {
      mes: { pago: 0, a_pagar: 0, total: 0 },
      proximos_12: 0,
      primeiro_mes: primeiroMes,
      ultimo_mes: ultimoMes,
      distribuicao_12: [],
    },
  };
  if (categorias.length === 0) return vazio;

  const nomePorCategoria = new Map(categorias.map((c) => [c.id, c.nome]));
  const ids = [...nomePorCategoria.keys()];
  const daCasa = (categoriaId: string) => nomePorCategoria.has(categoriaId);

  const [regras, dividas, transacoesDoMes, transacoesFuturas] = await Promise.all([
    listarRegras(),
    listarDividasComStatus(),
    buscarDespesasDasCategorias(ids, mes, mes),
    buscarDespesasDasCategorias(ids, primeiroMes, ultimoMes),
  ]);

  const nomeRegraPorId = new Map(regras.map((r) => [r.id, r.nome]));
  const nomeDividaPorId = new Map(dividas.map((d) => [d.id, d.nome]));

  const transacoes: TransacaoCasa[] = transacoesDoMes.map((linha) => {
    const origem: OrigemTransacaoCasa = linha.recurring_rule_id
      ? "regra"
      : linha.divida_id
        ? "divida"
        : "avulsa";
    const nome =
      origem === "regra"
        ? (nomeRegraPorId.get(linha.recurring_rule_id!) ?? null)
        : origem === "divida"
          ? (nomeDividaPorId.get(linha.divida_id!) ?? null)
          : linha.descricao;

    return {
      id: linha.id,
      categoria_id: linha.categoria_id,
      categoria_nome: nomePorCategoria.get(linha.categoria_id)!,
      data: linha.data,
      nome,
      descricao: linha.descricao,
      valor: linha.valor,
      origem,
      pago: linha.pago,
      editavel: origem === "avulsa" && !linha.pago,
    };
  });

  const pago = somar(transacoesDoMes.filter((l) => l.pago));
  const total = somar(transacoesDoMes);

  return {
    ...vazio,
    sem_categorias: false,
    regras: regras
      .filter((regra) => regra.ativo && daCasa(regra.categoria_id))
      .map((regra) => ({
        ...regra,
        categoria_nome: nomePorCategoria.get(regra.categoria_id)!,
        valor: regra.tipo_valor === "fixo" ? regra.valor_fixo : regra.valor_estimado,
      })),
    transacoes,
    dividas: dividas
      .filter((divida) => divida.ativo && !divida.quitada && daCasa(divida.categoria_id))
      .map((divida) => ({
        id: divida.id,
        nome: divida.nome,
        categoria_nome: nomePorCategoria.get(divida.categoria_id)!,
        parcelas_pagas: divida.parcelas_pagas,
        quantidade_parcelas: divida.quantidade_parcelas,
        valor_parcela: divida.valor_parcela,
      })),
    totais: {
      ...vazio.totais,
      mes: { pago, a_pagar: total - pago, total },
      proximos_12: somar(transacoesFuturas),
      distribuicao_12: distribuirPorCategoria(transacoesFuturas, nomePorCategoria),
    },
  };
}

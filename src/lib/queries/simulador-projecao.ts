import type { SupabaseClient } from "@supabase/supabase-js";

import { calcularReceitaLiquida } from "@/lib/actions/calcular-receita-liquida";
import { listarDividas } from "@/lib/queries/dividas";
import { listarFontesRenda } from "@/lib/queries/fontes-renda";
import { buscarVigenciasTributarias } from "@/lib/queries/pj-tax-config";
import { listarRegras } from "@/lib/queries/regras";
import type { Divida } from "@/lib/schemas/divida.schema";
import type { PjTaxConfig } from "@/lib/schemas/pj-tax-config.schema";
import type { AlteracaoInput } from "@/lib/schemas/simulador.schema";
import { createClient } from "@/lib/supabase/server";
import { gerarMesesReferencia, mesAtualSaoPaulo } from "@/lib/utils";

const N_TRANSACOES_MEDIA = 3;

export interface ProjecaoMesCenario {
  mes_referencia: string;
  receita_real: number;
  receita_cenario: number;
  despesa_real: number;
  despesa_cenario: number;
  saldo_real: number;
  saldo_cenario: number;
  despesas_dividas_real: number;
  despesas_dividas_cenario: number;
  despesas_recorrentes_real: number;
  despesas_recorrentes_cenario: number;
}

export interface ProjecaoCenarioResultado {
  mes_inicial: string;
  meses: number;
  projecao: ProjecaoMesCenario[];
  avisos: string[];
}

function media(valores: number[]): number {
  return valores.reduce((soma, v) => soma + v, 0) / valores.length;
}

/**
 * Média das últimas transações reais confirmadas (RF03 do PRD), calculada
 * uma única vez e reaproveitada como valor constante em todo o horizonte do
 * Simulador (RF07/ADR desta spec) — nunca recalculada mês a mês.
 */
async function buscarMediaHistorica(
  supabase: SupabaseClient,
  campo: "recurring_rule_id" | "income_source_id",
  id: string,
  campoValor: "valor" | "valor_liquido"
): Promise<number | null> {
  const { data, error } = await supabase
    .from("transactions")
    .select(campoValor)
    .eq(campo, id)
    .eq("pago", true)
    .order("data", { ascending: false })
    .limit(N_TRANSACOES_MEDIA);

  if (error) throw error;
  const valores = (data ?? [])
    .map((t) => (t as Record<string, number | null>)[campoValor])
    .filter((v): v is number => v !== null);

  return valores.length > 0 ? media(valores) : null;
}

/** Mesma janela de validade de `recurring_rules` usada pela materialização real. */
function regraValidaNoMes(
  regra: { data_inicio: string; data_fim: string | null },
  mesReferencia: string
): boolean {
  const [ano, mes] = mesReferencia.split("-").map(Number);
  const primeiroDia = `${mesReferencia}-01`;
  const ultimoDia = `${mesReferencia}-${String(new Date(ano, mes, 0).getDate()).padStart(2, "0")}`;
  if (regra.data_inicio > ultimoDia) return false;
  if (regra.data_fim && regra.data_fim < primeiroDia) return false;
  return true;
}

/** Mesma janela fixa de parcelamento de `dividas` usada pela materialização real. */
function dividaValidaNoMes(
  divida: { data_inicio: string; quantidade_parcelas: number },
  mesReferencia: string
): boolean {
  const mesInicial = divida.data_inicio.slice(0, 7);
  const mesFinal = gerarMesesReferencia(mesInicial, divida.quantidade_parcelas).at(-1)!;
  return mesReferencia >= mesInicial && mesReferencia <= mesFinal;
}

function encontrarVigenciaParaMes(
  vigencias: PjTaxConfig[],
  mesReferencia: string
): PjTaxConfig | null {
  const primeiroDia = `${mesReferencia}-01`;
  const candidatas = vigencias.filter(
    (v) => v.vigencia_inicio <= primeiroDia && (v.vigencia_fim === null || v.vigencia_fim >= primeiroDia)
  );
  if (candidatas.length === 0) return null;
  return candidatas.sort((a, b) => b.vigencia_inicio.localeCompare(a.vigencia_inicio))[0];
}

interface OverrideRenda {
  mes_inicio: string;
  valor: number;
}

/**
 * Entre os overrides ("informar_renda") de uma fonte, escolhe o de
 * `mes_inicio` mais recente que já valha no mês avaliado — mesmo critério
 * de vigência usado em `encontrarVigenciaParaMes`.
 */
function encontrarOverrideRenda(
  overrides: OverrideRenda[],
  mesReferencia: string
): OverrideRenda | null {
  const candidatos = overrides.filter((o) => o.mes_inicio <= mesReferencia);
  if (candidatos.length === 0) return null;
  return candidatos.sort((a, b) => b.mes_inicio.localeCompare(a.mes_inicio))[0];
}

type BaseFonte =
  | { tipo: "nota_fiscal"; valorBrutoBase: number }
  | { tipo: "outro"; valorLiquidoBase: number };

/**
 * Calcula a projeção de um cenário: a situação real atual (dívidas, contas
 * recorrentes e rendas ativas — RF06) somada às alterações hipotéticas do
 * cenário, mês a mês, inteiramente em memória (nunca grava `transactions`/
 * `dividas` reais). Recebe `AlteracaoInput[]` (sem `id`/`cenario_id`) — nem
 * `id` nem `cenario_id` são usados no cálculo, então tanto alterações já
 * salvas (`Alteracao[]`, superset estrutural) quanto uma lista ainda não
 * salva vinda direto do client (preview ao vivo) servem aqui.
 */
export async function calcularProjecaoCenario(
  alteracoes: AlteracaoInput[],
  meses: number
): Promise<ProjecaoCenarioResultado> {
  const supabase = await createClient();
  const mesInicial = mesAtualSaoPaulo();
  const mesesHorizonte = gerarMesesReferencia(mesInicial, meses);

  const [dividas, regras, fontes, vigenciasResp] = await Promise.all([
    listarDividas(),
    listarRegras(),
    listarFontesRenda(),
    buscarVigenciasTributarias(),
  ]);

  const dividasAtivas = dividas.filter((d) => d.ativo);
  const regrasAtivas = regras.filter((r) => r.ativo);
  const fontesAtivas = fontes.filter((f) => f.ativo);
  const vigencias = [
    ...(vigenciasResp.atual ? [vigenciasResp.atual] : []),
    ...vigenciasResp.historico,
  ];

  const dividasPorId = new Map<string, Divida>(dividasAtivas.map((d) => [d.id, d]));
  const avisos: string[] = [];

  /**
   * Alterações "informar_renda" (não são hipóteses — corrigem uma lacuna
   * real de dado ausente) afetam a baseline usada tanto no real quanto no
   * cenário, diferente das demais alterações (deltas só do cenário).
   */
  const overridesPorFonte = new Map<string, OverrideRenda[]>();
  for (const alteracao of alteracoes) {
    if (alteracao.tipo !== "informar_renda") continue;
    const lista = overridesPorFonte.get(alteracao.fonte_id) ?? [];
    lista.push({ mes_inicio: alteracao.mes_inicio, valor: alteracao.valor });
    overridesPorFonte.set(alteracao.fonte_id, lista);
  }

  const valorRegraPorId = new Map<string, number>();
  await Promise.all(
    regrasAtivas.map(async (regra) => {
      if (regra.tipo_valor === "fixo") {
        valorRegraPorId.set(regra.id, regra.valor_fixo!);
        return;
      }
      const valorMedio = await buscarMediaHistorica(
        supabase,
        "recurring_rule_id",
        regra.id,
        "valor"
      );
      if (valorMedio !== null) {
        valorRegraPorId.set(regra.id, valorMedio);
      } else {
        avisos.push(
          `Conta recorrente "${regra.nome}" ainda não tem nenhuma transação confirmada — não entrou no cálculo do cenário.`
        );
      }
    })
  );

  const basePorFonte = new Map<string, BaseFonte>();
  await Promise.all(
    fontesAtivas.map(async (fonte) => {
      if (fonte.tipo === "nota_fiscal") {
        if (fonte.tipo_valor === "fixo") {
          basePorFonte.set(fonte.id, { tipo: "nota_fiscal", valorBrutoBase: fonte.valor_bruto! });
          return;
        }
        const valorMedio = await buscarMediaHistorica(
          supabase,
          "income_source_id",
          fonte.id,
          "valor"
        );
        if (valorMedio !== null) {
          basePorFonte.set(fonte.id, { tipo: "nota_fiscal", valorBrutoBase: valorMedio });
        } else if (!overridesPorFonte.has(fonte.id)) {
          avisos.push(
            `Fonte de renda "${fonte.nome}" ainda não tem nenhuma transação confirmada — não entrou no cálculo do cenário. Adicione uma alteração "Informar renda" para esta fonte.`
          );
        }
        return;
      }

      if (fonte.tipo_valor === "fixo") {
        basePorFonte.set(fonte.id, { tipo: "outro", valorLiquidoBase: fonte.valor_liquido! });
        return;
      }
      const valorMedio = await buscarMediaHistorica(
        supabase,
        "income_source_id",
        fonte.id,
        "valor_liquido"
      );
      if (valorMedio !== null) {
        basePorFonte.set(fonte.id, { tipo: "outro", valorLiquidoBase: valorMedio });
      } else if (!overridesPorFonte.has(fonte.id)) {
        avisos.push(
          `Fonte de renda "${fonte.nome}" ainda não tem nenhuma transação confirmada — não entrou no cálculo do cenário. Adicione uma alteração "Informar renda" para esta fonte.`
        );
      }
    })
  );

  const algumaFonteNotaFiscalAtiva = fontesAtivas.some((f) => f.tipo === "nota_fiscal");
  if (algumaFonteNotaFiscalAtiva && vigencias.length === 0) {
    avisos.push(
      "Nenhuma configuração tributária cadastrada — a receita de nota fiscal não entrou no cálculo do cenário."
    );
  }

  let mesesSemVigencia = 0;

  const projecao: ProjecaoMesCenario[] = mesesHorizonte.map((mes) => {
    let receita = 0;
    for (const fonte of fontesAtivas) {
      const overrides = overridesPorFonte.get(fonte.id);
      const override = overrides ? encontrarOverrideRenda(overrides, mes) : null;

      if (override) {
        if (fonte.tipo === "nota_fiscal") {
          const vigencia = encontrarVigenciaParaMes(vigencias, mes);
          if (!vigencia) {
            mesesSemVigencia++;
            continue;
          }
          receita += calcularReceitaLiquida(override.valor, vigencia).valor_liquido;
        } else {
          receita += override.valor;
        }
        continue;
      }

      const base = basePorFonte.get(fonte.id);
      if (!base) continue;
      if (base.tipo === "nota_fiscal") {
        const vigencia = encontrarVigenciaParaMes(vigencias, mes);
        if (!vigencia) {
          mesesSemVigencia++;
          continue;
        }
        receita += calcularReceitaLiquida(base.valorBrutoBase, vigencia).valor_liquido;
      } else {
        receita += base.valorLiquidoBase;
      }
    }

    let despesasDividas = 0;
    for (const divida of dividasAtivas) {
      if (dividaValidaNoMes(divida, mes)) despesasDividas += divida.valor_parcela;
    }

    let despesasRecorrentes = 0;
    for (const regra of regrasAtivas) {
      if (!regraValidaNoMes(regra, mes)) continue;
      const valor = valorRegraPorId.get(regra.id);
      if (valor !== undefined) despesasRecorrentes += valor;
    }

    let deltaReceita = 0;
    let deltaDespesasDividas = 0;
    let deltaDespesasOutras = 0;

    for (const alteracao of alteracoes) {
      if (alteracao.tipo === "nova_divida") {
        const janela = gerarMesesReferencia(alteracao.mes_inicio, alteracao.quantidade_parcelas);
        if (janela.includes(mes)) deltaDespesasDividas += alteracao.valor_parcela;
        continue;
      }

      if (alteracao.tipo === "quitacao_divida") {
        if (mes < alteracao.mes_inicio) continue;
        const divida = dividasPorId.get(alteracao.divida_id);
        if (divida && dividaValidaNoMes(divida, mes)) {
          deltaDespesasDividas -= divida.valor_parcela;
        }
        continue;
      }

      if (alteracao.tipo === "informar_renda") {
        // Já aplicado à baseline (receita), acima — não é um delta de cenário.
        continue;
      }

      const dentroDaJanela =
        alteracao.recorrencia === "unico"
          ? mes === alteracao.mes_inicio
          : mes >= alteracao.mes_inicio &&
            (alteracao.mes_fim === null || mes <= alteracao.mes_fim);

      if (!dentroDaJanela) continue;
      if (alteracao.tipo_transacao === "receita") {
        deltaReceita += alteracao.valor;
      } else {
        deltaDespesasOutras += alteracao.valor;
      }
    }

    const despesasDividasCenario = despesasDividas + deltaDespesasDividas;
    const despesasRecorrentesCenario = despesasRecorrentes;
    const receitaCenario = receita + deltaReceita;
    const despesaRealTotal = despesasDividas + despesasRecorrentes;
    const despesaCenarioTotal =
      despesasDividasCenario + despesasRecorrentesCenario + deltaDespesasOutras;

    return {
      mes_referencia: mes,
      receita_real: receita,
      receita_cenario: receitaCenario,
      despesa_real: despesaRealTotal,
      despesa_cenario: despesaCenarioTotal,
      saldo_real: receita - despesaRealTotal,
      saldo_cenario: receitaCenario - despesaCenarioTotal,
      despesas_dividas_real: despesasDividas,
      despesas_dividas_cenario: despesasDividasCenario,
      despesas_recorrentes_real: despesasRecorrentes,
      despesas_recorrentes_cenario: despesasRecorrentesCenario,
    };
  });

  if (mesesSemVigencia > 0) {
    avisos.push(
      `${mesesSemVigencia} mês(es) do horizonte não têm configuração tributária vigente — a receita de nota fiscal ficou de fora deles.`
    );
  }

  return { mes_inicial: mesInicial, meses, projecao, avisos };
}

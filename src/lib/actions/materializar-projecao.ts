import { calcularReceitaLiquida } from "@/lib/actions/calcular-receita-liquida";
import { buscarVigenciaPara } from "@/lib/queries/pj-tax-config";
import { listarDividas } from "@/lib/queries/dividas";
import { listarFontesRenda } from "@/lib/queries/fontes-renda";
import { listarRegras } from "@/lib/queries/regras";
import type {
  MaterializarProjecaoInput,
  MaterializarProjecaoResultado,
} from "@/lib/schemas/projecao.schema";
import { createClient } from "@/lib/supabase/server";
import { adicionarDias, gerarMesesReferencia, hojeSaoPaulo, mesAtualSaoPaulo } from "@/lib/utils";
import type { SupabaseClient } from "@supabase/supabase-js";

const N_TRANSACOES_MEDIA = 3;

export class ProjecaoError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ProjecaoError";
    this.status = status;
  }
}

/** Clampa o dia ao último dia do mês (ex: dia 31 em fevereiro → 28/29). */
function construirData(mesReferencia: string, dia: number): string {
  const [ano, mes] = mesReferencia.split("-").map(Number);
  const ultimoDia = new Date(ano, mes, 0).getDate();
  const diaClamped = Math.min(dia, ultimoDia);
  return `${mesReferencia}-${String(diaClamped).padStart(2, "0")}`;
}

function media(valores: number[]): number {
  return valores.reduce((soma, v) => soma + v, 0) / valores.length;
}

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

/**
 * Uma dívida tem uma janela de parcelamento fixa e determinística (RF04,
 * spec 009): do mês de `data_inicio` até `quantidade_parcelas` meses depois.
 * Fora dessa janela, nunca gera nova parcela — dispensa contar quantas
 * parcelas já foram materializadas.
 */
function dividaValidaNoMes(
  divida: { data_inicio: string; quantidade_parcelas: number },
  mesReferencia: string
): boolean {
  const mesInicial = divida.data_inicio.slice(0, 7);
  const mesFinal = gerarMesesReferencia(mesInicial, divida.quantidade_parcelas).at(-1)!;
  return mesReferencia >= mesInicial && mesReferencia <= mesFinal;
}

async function existeTransacaoGerada(
  supabase: SupabaseClient,
  mesReferencia: string,
  filtro:
    | { recurring_rule_id: string }
    | { income_source_id: string }
    | { divida_id: string }
    | { cenario: true }
): Promise<boolean> {
  let query = supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("mes_referencia", mesReferencia)
    .eq("origem", "gerado");

  if ("recurring_rule_id" in filtro) {
    query = query.eq("recurring_rule_id", filtro.recurring_rule_id);
  } else if ("income_source_id" in filtro) {
    query = query.eq("income_source_id", filtro.income_source_id);
  } else if ("divida_id" in filtro) {
    query = query.eq("divida_id", filtro.divida_id);
  } else {
    query = query.eq("tipo", "receita").is("income_source_id", null);
  }

  const { count, error } = await query;
  if (error) throw new ProjecaoError("Não foi possível verificar duplicidade da projeção.", 503);
  return (count ?? 0) > 0;
}

async function buscarUltimasTransacoesReais(
  supabase: SupabaseClient,
  campo: "recurring_rule_id" | "income_source_id",
  id: string,
  n: number
): Promise<number[]> {
  const { data, error } = await supabase
    .from("transactions")
    .select("valor")
    .eq(campo, id)
    .eq("pago", true)
    .order("data", { ascending: false })
    .limit(n);

  if (error) throw new ProjecaoError("Não foi possível buscar o histórico real.", 503);
  return (data ?? []).map((t) => t.valor as number);
}

interface NovaTransacao {
  categoria_id: string;
  recurring_rule_id: string | null;
  income_source_id: string | null;
  divida_id: string | null;
  data: string;
  mes_referencia: string;
  valor: number;
  valor_liquido: number | null;
  valor_projetado: number | null;
  tipo: "receita" | "despesa";
  pago: boolean;
  origem: "manual" | "gerado";
  fonte_tipo: "nota_fiscal" | "outro" | "clt" | null;
  user_id: string;
}

async function inserirTransacao(supabase: SupabaseClient, transacao: NovaTransacao) {
  const { error } = await supabase.from("transactions").insert(transacao);
  if (error) {
    throw new ProjecaoError("Não foi possível materializar uma transação.", 503);
  }
}

/**
 * Materializa despesas (recurring_rules ativas) e receita (income_sources
 * ativas ou cenário) em `transactions` para os meses solicitados (RF01).
 * Nunca duplica entradas já geradas para o mesmo mês/regra ou mês/fonte
 * (ou mês/cenário). Regras/fontes variáveis sem histórico real são
 * puladas com aviso, sem interromper as demais (ADR-003, spec 005).
 */
export async function materializarProjecao(
  input: MaterializarProjecaoInput
): Promise<MaterializarProjecaoResultado> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new ProjecaoError("Não autenticado", 401);
  }

  const mesInicial = input.mes_inicial ?? mesAtualSaoPaulo();
  if (mesInicial < mesAtualSaoPaulo()) {
    throw new ProjecaoError("Não é possível projetar um mês anterior ao atual.", 400);
  }

  const meses = gerarMesesReferencia(mesInicial, input.meses);
  const avisos: string[] = [];
  let criadas = 0;

  const regras = (await listarRegras()).filter((r) => r.ativo);
  const fontes = input.cenario ? [] : (await listarFontesRenda()).filter((f) => f.ativo);
  const dividas = (await listarDividas()).filter((d) => d.ativo);

  for (const mes of meses) {
    for (const regra of regras) {
      if (!regraValidaNoMes(regra, mes)) continue;
      if (await existeTransacaoGerada(supabase, mes, { recurring_rule_id: regra.id })) {
        continue;
      }

      let valor: number;
      if (regra.tipo_valor === "fixo") {
        valor = regra.valor_fixo!;
      } else {
        const ultimas = await buscarUltimasTransacoesReais(
          supabase,
          "recurring_rule_id",
          regra.id,
          N_TRANSACOES_MEDIA
        );
        if (ultimas.length === 0) {
          avisos.push(`Regra "${regra.nome}" sem histórico real — pulada em ${mes}`);
          continue;
        }
        valor = media(ultimas);
      }

      await inserirTransacao(supabase, {
        categoria_id: regra.categoria_id,
        recurring_rule_id: regra.id,
        income_source_id: null,
        divida_id: null,
        data: construirData(mes, regra.dia_vencimento),
        mes_referencia: mes,
        valor,
        valor_liquido: null,
        valor_projetado: regra.tipo_valor === "variavel" ? valor : null,
        tipo: "despesa",
        pago: false,
        origem: "gerado",
        fonte_tipo: null,
        user_id: user.id,
      });
      criadas++;
    }

    for (const divida of dividas) {
      if (!dividaValidaNoMes(divida, mes)) continue;
      if (await existeTransacaoGerada(supabase, mes, { divida_id: divida.id })) {
        continue;
      }

      await inserirTransacao(supabase, {
        categoria_id: divida.categoria_id,
        recurring_rule_id: null,
        income_source_id: null,
        divida_id: divida.id,
        data: construirData(mes, divida.dia_vencimento),
        mes_referencia: mes,
        valor: divida.valor_parcela,
        valor_liquido: null,
        valor_projetado: null,
        tipo: "despesa",
        pago: false,
        origem: "gerado",
        fonte_tipo: null,
        user_id: user.id,
      });
      criadas++;
    }

    if (input.cenario) {
      if (!(await existeTransacaoGerada(supabase, mes, { cenario: true }))) {
        const cenario = input.cenario;
        const tipoCenario = cenario.tipo ?? "nota_fiscal";

        if (tipoCenario === "nota_fiscal") {
          const config = await buscarVigenciaPara(mes);
          if (!config) {
            avisos.push(`Nenhuma configuração tributária vigente em ${mes} — receita do cenário pulada`);
          } else {
            const resultado = calcularReceitaLiquida(cenario.valor_bruto, config);
            await inserirTransacao(supabase, {
              categoria_id: cenario.categoria_id,
              recurring_rule_id: null,
              income_source_id: null,
              divida_id: null,
              data: `${mes}-01`,
              mes_referencia: mes,
              valor: cenario.valor_bruto,
              valor_liquido: resultado.valor_liquido,
              valor_projetado: null,
              tipo: "receita",
              pago: false,
              origem: "gerado",
              fonte_tipo: "nota_fiscal",
              user_id: user.id,
            });
            criadas++;
          }
        } else {
          await inserirTransacao(supabase, {
            categoria_id: cenario.categoria_id,
            recurring_rule_id: null,
            income_source_id: null,
            divida_id: null,
            data: `${mes}-01`,
            mes_referencia: mes,
            valor: cenario.valor_bruto,
            valor_liquido: cenario.valor_liquido!,
            valor_projetado: null,
            tipo: "receita",
            pago: false,
            origem: "gerado",
            fonte_tipo: tipoCenario,
            user_id: user.id,
          });
          criadas++;
        }
      }
    } else {
      for (const fonte of fontes) {
        if (await existeTransacaoGerada(supabase, mes, { income_source_id: fonte.id })) {
          continue;
        }

        let valorBruto: number;
        if (fonte.tipo_valor === "fixo") {
          valorBruto = fonte.valor_bruto!;
        } else {
          const ultimas = await buscarUltimasTransacoesReais(
            supabase,
            "income_source_id",
            fonte.id,
            N_TRANSACOES_MEDIA
          );
          if (ultimas.length === 0) {
            avisos.push(`Fonte de renda "${fonte.nome}" sem histórico real — pulada em ${mes}`);
            continue;
          }
          valorBruto = media(ultimas);
        }

        let valorLiquido: number;
        if (fonte.tipo === "nota_fiscal") {
          const config = await buscarVigenciaPara(mes);
          if (!config) {
            avisos.push(
              `Nenhuma configuração tributária vigente em ${mes} — receita de "${fonte.nome}" pulada`
            );
            continue;
          }
          valorLiquido = calcularReceitaLiquida(valorBruto, config).valor_liquido;
        } else {
          valorLiquido = fonte.valor_liquido!;
        }

        await inserirTransacao(supabase, {
          categoria_id: fonte.categoria_id,
          recurring_rule_id: null,
          income_source_id: fonte.id,
          divida_id: null,
          data: construirData(mes, fonte.dia_recebimento),
          mes_referencia: mes,
          valor: valorBruto,
          valor_liquido: valorLiquido,
          valor_projetado: fonte.tipo_valor === "variavel" ? valorBruto : null,
          tipo: "receita",
          pago: false,
          origem: "gerado",
          fonte_tipo: fonte.tipo,
          user_id: user.id,
        });
        criadas++;
      }
    }
  }

  return { transacoes_criadas: criadas, avisos };
}

const MAX_MESES_PROJECAO = 12;

function contarMesesEntre(mesInicial: string, mesFinal: string): number {
  const [anoInicial, mesI] = mesInicial.split("-").map(Number);
  const [anoFinal, mesF] = mesFinal.split("-").map(Number);
  return (anoFinal - anoInicial) * 12 + (mesF - mesI) + 1;
}

/**
 * Garante que a projeção esteja materializada até `dias` a partir de hoje
 * (RF10, ADR-004, spec 010) — só materializa quando o mês do último dia do
 * horizonte ainda não tiver nenhuma `transaction` gerada, reaproveitando a
 * mesma checagem de duplicidade de `materializarProjecao` (RF02 do PRD).
 */
export async function garantirHorizonteMinimo(dias: number): Promise<void> {
  const supabase = await createClient();
  const mesFinalNecessario = adicionarDias(hojeSaoPaulo(), dias - 1).slice(0, 7);

  const { count, error } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("mes_referencia", mesFinalNecessario);

  if (error) {
    throw new ProjecaoError("Não foi possível verificar o horizonte materializado.", 503);
  }

  if ((count ?? 0) > 0) return;

  const mesInicial = mesAtualSaoPaulo();
  const meses = Math.min(contarMesesEntre(mesInicial, mesFinalNecessario), MAX_MESES_PROJECAO);

  await materializarProjecao({ meses, mes_inicial: mesInicial });
}

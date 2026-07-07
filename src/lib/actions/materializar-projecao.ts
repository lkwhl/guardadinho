import { calcularReceitaLiquida } from "@/lib/actions/calcular-receita-liquida";
import { buscarVigenciaPara } from "@/lib/queries/pj-tax-config";
import { listarFontesRenda } from "@/lib/queries/fontes-renda";
import { listarRegras } from "@/lib/queries/regras";
import type {
  MaterializarProjecaoInput,
  MaterializarProjecaoResultado,
} from "@/lib/schemas/projecao.schema";
import { createClient } from "@/lib/supabase/server";
import { gerarMesesReferencia, mesAtualSaoPaulo } from "@/lib/utils";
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

async function existeTransacaoGerada(
  supabase: SupabaseClient,
  mesReferencia: string,
  filtro:
    | { recurring_rule_id: string }
    | { income_source_id: string }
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
  data: string;
  mes_referencia: string;
  valor: number;
  valor_liquido: number | null;
  valor_projetado: number | null;
  tipo: "receita" | "despesa";
  pago: boolean;
  origem: "manual" | "gerado";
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
        data: construirData(mes, regra.dia_vencimento),
        mes_referencia: mes,
        valor,
        valor_liquido: null,
        valor_projetado: regra.tipo_valor === "variavel" ? valor : null,
        tipo: "despesa",
        pago: false,
        origem: "gerado",
        user_id: user.id,
      });
      criadas++;
    }

    if (input.cenario) {
      if (!(await existeTransacaoGerada(supabase, mes, { cenario: true }))) {
        const config = await buscarVigenciaPara(mes);
        if (!config) {
          avisos.push(`Nenhuma configuração tributária vigente em ${mes} — receita do cenário pulada`);
        } else {
          const resultado = calcularReceitaLiquida(input.cenario.valor_bruto, config);
          await inserirTransacao(supabase, {
            categoria_id: input.cenario.categoria_id,
            recurring_rule_id: null,
            income_source_id: null,
            data: `${mes}-01`,
            mes_referencia: mes,
            valor: input.cenario.valor_bruto,
            valor_liquido: resultado.valor_liquido,
            valor_projetado: null,
            tipo: "receita",
            pago: false,
            origem: "gerado",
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

        const config = await buscarVigenciaPara(mes);
        if (!config) {
          avisos.push(
            `Nenhuma configuração tributária vigente em ${mes} — receita de "${fonte.nome}" pulada`
          );
          continue;
        }
        const resultado = calcularReceitaLiquida(valorBruto, config);

        await inserirTransacao(supabase, {
          categoria_id: fonte.categoria_id,
          recurring_rule_id: null,
          income_source_id: fonte.id,
          data: construirData(mes, fonte.dia_recebimento),
          mes_referencia: mes,
          valor: valorBruto,
          valor_liquido: resultado.valor_liquido,
          valor_projetado: fonte.tipo_valor === "variavel" ? valorBruto : null,
          tipo: "receita",
          pago: false,
          origem: "gerado",
          user_id: user.id,
        });
        criadas++;
      }
    }
  }

  return { transacoes_criadas: criadas, avisos };
}

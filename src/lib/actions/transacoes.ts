import { calcularReceitaLiquida } from "@/lib/actions/calcular-receita-liquida";
import { buscarVigenciaPara } from "@/lib/queries/pj-tax-config";
import { TransacaoSchema, type Transacao } from "@/lib/schemas/transacao.schema";
import { createClient } from "@/lib/supabase/server";

const COLUNAS =
  "id, categoria_id, recurring_rule_id, income_source_id, divida_id, data, mes_referencia, valor, valor_liquido, valor_projetado, tipo, pago, origem, fonte_tipo, created_at";
const ERRO_GENERICO_MSG =
  "Não foi possível atualizar a transação. Tente novamente.";

export class TransacaoError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "TransacaoError";
    this.status = status;
  }
}

/**
 * Marca uma transação gerada como paga (RF10), opcionalmente ajustando o
 * valor (RF11) — só o valor muda, `data`/`mes_referencia` permanecem os
 * originalmente gerados (ADR-004, spec 005). Para receita de fonte
 * `nota_fiscal` (ou `fonte_tipo` nulo, transação anterior a esta regra),
 * recalcula `valor_liquido` com a `pj_tax_config` vigente no
 * `mes_referencia` (nunca a vigência atual). Para receita de fonte
 * `outro`/`clt`, não há tributação a recalcular — `valorLiquido` precisa
 * ser informado manualmente (spec 012).
 */
export async function marcarComoPaga(
  id: string,
  valor?: number,
  valorLiquido?: number
): Promise<Transacao> {
  const supabase = await createClient();

  const { data: atual, error: erroConsulta } = await supabase
    .from("transactions")
    .select("tipo, mes_referencia, valor, fonte_tipo")
    .eq("id", id)
    .single();

  if (erroConsulta) {
    throw new TransacaoError("Transação não encontrada", 404);
  }

  const novoValor = valor ?? atual.valor;
  let novoValorLiquido: number | null = null;

  if (atual.tipo === "receita") {
    const tributadaPorConfig = atual.fonte_tipo === null || atual.fonte_tipo === "nota_fiscal";

    if (tributadaPorConfig) {
      const config = await buscarVigenciaPara(atual.mes_referencia);
      if (!config) {
        throw new TransacaoError(
          "Nenhuma configuração tributária vigente para recalcular o valor líquido.",
          409
        );
      }
      novoValorLiquido = calcularReceitaLiquida(novoValor, config).valor_liquido;
    } else {
      if (valorLiquido === undefined) {
        throw new TransacaoError(
          "Informe o valor líquido para confirmar o pagamento desta transação.",
          400
        );
      }
      novoValorLiquido = valorLiquido;
    }
  }

  const { data, error } = await supabase
    .from("transactions")
    .update({
      valor: novoValor,
      valor_liquido: novoValorLiquido,
      pago: true,
    })
    .eq("id", id)
    .select(COLUNAS)
    .single();

  if (error) {
    throw new TransacaoError(ERRO_GENERICO_MSG, 503);
  }

  return TransacaoSchema.parse(data);
}

/** Exclui uma transação gerada ainda não paga (RF12); recusa se já paga (RF13). */
export async function excluirTransacaoGerada(id: string): Promise<void> {
  const supabase = await createClient();

  const { data: atual, error: erroConsulta } = await supabase
    .from("transactions")
    .select("pago, origem")
    .eq("id", id)
    .single();

  if (erroConsulta) {
    throw new TransacaoError("Transação não encontrada", 404);
  }

  if (atual.origem !== "gerado") {
    throw new TransacaoError("Somente transações geradas podem ser excluídas", 409);
  }

  if (atual.pago) {
    throw new TransacaoError("Transações já pagas não podem ser excluídas", 409);
  }

  const { error } = await supabase.from("transactions").delete().eq("id", id);

  if (error) {
    throw new TransacaoError(ERRO_GENERICO_MSG, 503);
  }
}

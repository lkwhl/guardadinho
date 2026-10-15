import { categoriaDeDespesaValida } from "@/lib/queries/categorias";
import type { SubtipoCategoria } from "@/lib/schemas/categoria.schema";
import {
  TransacaoSchema,
  type AvulsaEdicaoInput,
  type AvulsaInput,
  type Transacao,
} from "@/lib/schemas/transacao.schema";
import { createClient } from "@/lib/supabase/server";
import { mesAtualSaoPaulo } from "@/lib/utils";

const COLUNAS =
  "id, categoria_id, recurring_rule_id, income_source_id, divida_id, data, mes_referencia, valor, valor_liquido, valor_projetado, tipo, pago, origem, fonte_tipo, descricao, created_at";
const ERRO_GENERICO_MSG =
  "Não foi possível atualizar a transação. Tente novamente.";
const CATEGORIA_INVALIDA_MSG = "Selecione uma categoria válida para esta tela.";
const AVULSA_PAGA_MSG = "Despesa já paga não pode ser alterada";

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
 * originalmente gerados (ADR-004, spec 005). Receita de fonte `nota_fiscal`
 * (ou `fonte_tipo` nulo) grava só o valor total, sem valor líquido — os
 * impostos são lançados como despesa (RF06, spec 034). Para receita de
 * fonte `mei`/`outro`/`clt`, `valorLiquido` continua sendo informado
 * manualmente (spec 012, spec 024).
 */
export async function marcarComoPaga(
  id: string,
  valor?: number,
  valorLiquido?: number
): Promise<Transacao> {
  const supabase = await createClient();

  const { data: atual, error: erroConsulta } = await supabase
    .from("transactions")
    .select("tipo, valor, fonte_tipo")
    .eq("id", id)
    .single();

  if (erroConsulta) {
    throw new TransacaoError("Transação não encontrada", 404);
  }

  const novoValor = valor ?? atual.valor;
  let novoValorLiquido: number | null = null;

  // PJ (`nota_fiscal`/null) grava só o valor total; MEI/CLT/Outro exigem o
  // valor líquido manual (ADR-056).
  const exigeValorLiquidoManual =
    atual.tipo === "receita" && atual.fonte_tipo !== null && atual.fonte_tipo !== "nota_fiscal";

  if (exigeValorLiquidoManual) {
    if (valorLiquido === undefined) {
      throw new TransacaoError(
        "Informe o valor líquido para confirmar o pagamento desta transação.",
        400
      );
    }
    novoValorLiquido = valorLiquido;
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

function camposAvulsa(input: AvulsaEdicaoInput) {
  return {
    categoria_id: input.categoria_id,
    data: input.data,
    mes_referencia: input.data.slice(0, 7),
    valor: input.valor,
    descricao: input.descricao || null,
  };
}

async function exigirCategoriaValida(categoriaId: string, subtipo?: SubtipoCategoria) {
  if (!(await categoriaDeDespesaValida(categoriaId, subtipo))) {
    throw new TransacaoError(CATEGORIA_INVALIDA_MSG, 422);
  }
}

/**
 * Busca uma despesa avulsa editável do usuário (spec 036, RF12/RF13): 404 se
 * não for avulsa (manual, sem vínculos), 409 se já estiver paga.
 */
async function exigirAvulsaAPagar(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("pago")
    .eq("id", id)
    .eq("tipo", "despesa")
    .eq("origem", "manual")
    .is("recurring_rule_id", null)
    .is("divida_id", null)
    .is("income_source_id", null)
    .maybeSingle();

  if (error) throw new TransacaoError(ERRO_GENERICO_MSG, 503);
  if (!data) throw new TransacaoError("Despesa não encontrada", 404);
  if (data.pago) throw new TransacaoError(AVULSA_PAGA_MSG, 409);
}

/**
 * Cria uma despesa avulsa (spec 036, RF09). `subtipo` restringe a categoria
 * quando a criação vem de uma tela específica (Casa, Investimentos).
 */
export async function criarAvulsa(
  input: AvulsaInput,
  subtipo?: SubtipoCategoria
): Promise<Transacao> {
  await exigirCategoriaValida(input.categoria_id, subtipo);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new TransacaoError("Não autenticado", 401);

  const { data, error } = await supabase
    .from("transactions")
    .insert({
      ...camposAvulsa(input),
      user_id: user.id,
      tipo: "despesa",
      origem: "manual",
      pago: input.pago,
    })
    .select(COLUNAS)
    .single();

  if (error) throw new TransacaoError("Não foi possível salvar a despesa. Tente novamente.", 503);
  return TransacaoSchema.parse(data);
}

/** Edita uma despesa avulsa ainda não paga (spec 036, RF12/RF13). */
export async function atualizarAvulsa(
  id: string,
  input: AvulsaEdicaoInput,
  subtipo?: SubtipoCategoria
): Promise<Transacao> {
  await exigirAvulsaAPagar(id);
  await exigirCategoriaValida(input.categoria_id, subtipo);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .update(camposAvulsa(input))
    .eq("id", id)
    .eq("pago", false)
    .select(COLUNAS)
    .single();

  if (error) throw new TransacaoError(ERRO_GENERICO_MSG, 503);
  return TransacaoSchema.parse(data);
}

/** Exclui uma despesa avulsa ainda não paga (spec 036, RF12/RF13). */
export async function excluirAvulsa(id: string): Promise<void> {
  await exigirAvulsaAPagar(id);

  const supabase = await createClient();
  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("pago", false);

  if (error) throw new TransacaoError(ERRO_GENERICO_MSG, 503);
}

/**
 * Exclui em massa as transações geradas indicadas (RF05, spec 016) — reaplica
 * as mesmas condições de `excluirTransacaoGerada` (origem='gerado', pago=false,
 * mes_referencia >= mês atual) diretamente no `DELETE`, ignorando silenciosamente
 * qualquer id que não atenda a elas (RF06/RF07/ADR-B: nunca confia cegamente na
 * seleção vinda do client). Uma única instrução SQL, atômica por natureza no
 * Postgres — sem necessidade de função RPC (ADR-A).
 */
export async function excluirProjecoesEmMassa(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;

  const supabase = await createClient();

  const { error, count } = await supabase
    .from("transactions")
    .delete({ count: "exact" })
    .in("id", ids)
    .eq("origem", "gerado")
    .eq("pago", false)
    .gte("mes_referencia", mesAtualSaoPaulo());

  if (error) {
    throw new TransacaoError(ERRO_GENERICO_MSG, 503);
  }

  return count ?? 0;
}

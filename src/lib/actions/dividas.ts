import { buscarParcelasDivida } from "@/lib/queries/dividas";
import {
  DividaSchema,
  type Divida,
  type DividaEdicaoInput,
  type DividaInput,
} from "@/lib/schemas/divida.schema";
import type { QuitacaoAntecipadaInput } from "@/lib/schemas/quitacao-antecipada.schema";
import { createClient } from "@/lib/supabase/server";

const ERRO_GENERICO_MSG = "Não foi possível salvar a dívida. Tente novamente.";
const ERRO_QUITACAO_MSG =
  "Não foi possível processar a quitação antecipada. Tente novamente.";

export class DividaError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "DividaError";
    this.status = status;
  }
}

/**
 * Parâmetros da função RPC `fn_upsert_divida` (spec 013): grava a dívida e, na
 * mesma transação de banco, materializa parcelas futuras que faltarem
 * (criação/reativação) ou propaga o novo valor da parcela para as já geradas e
 * não pagas (edição de valor_parcela) — tudo-ou-nada (RF06/RNF-A).
 */
function paramsRpc(input: DividaInput, id: string | null) {
  return {
    p_id: id,
    p_categoria_id: input.categoria_id,
    p_nome: input.nome,
    p_valor_parcela: input.valor_parcela,
    p_quantidade_parcelas: input.quantidade_parcelas,
    p_dia_vencimento: input.dia_vencimento,
    p_data_inicio: input.data_inicio,
    p_ativo: input.ativo,
  };
}

/**
 * `essencial` fica fora das RPCs de dívida (spec 037): é uma marcação sem
 * efeito nas parcelas, gravada logo após a dívida.
 */
async function gravarEssencial(divida: Divida, essencial?: boolean) {
  if (essencial === undefined || essencial === divida.essencial) return divida;

  const supabase = await createClient();
  const { error } = await supabase.from("dividas").update({ essencial }).eq("id", divida.id);

  if (error) throw new DividaError(ERRO_GENERICO_MSG, 503);
  return { ...divida, essencial };
}

export async function criarDivida(input: DividaInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new DividaError("Não autenticado", 401);
  }

  const { data, error } = await supabase.rpc("fn_upsert_divida", paramsRpc(input, null));

  if (error) {
    throw new DividaError(ERRO_GENERICO_MSG, 503);
  }

  return gravarEssencial(DividaSchema.parse(data), input.essencial);
}

/**
 * Edição de dívida (spec 032, RF15-RF22). Se o par "parcelas pagas / total"
 * mudou, chama a RPC `fn_editar_parcelas_divida`, que numa única transação
 * grava ajuste/total/demais campos, apaga as parcelas futuras não pagas e
 * gera as restantes (ADR-006). Caso contrário, segue o fluxo de edição
 * existente via `fn_upsert_divida` (spec 013).
 */
export async function atualizarDivida(id: string, input: DividaEdicaoInput) {
  const parcelasAtuais = await buscarParcelasDivida(id);
  if (!parcelasAtuais) {
    throw new DividaError("Dívida não encontrada", 404);
  }

  const parcelasMudaram =
    input.parcelas_pagas !== parcelasAtuais.parcelas_pagas ||
    input.quantidade_parcelas !== parcelasAtuais.quantidade_parcelas;

  const supabase = await createClient();
  const { data, error } = parcelasMudaram
    ? await supabase.rpc("fn_editar_parcelas_divida", {
        p_id: id,
        p_categoria_id: input.categoria_id,
        p_nome: input.nome,
        p_valor_parcela: input.valor_parcela,
        p_dia_vencimento: input.dia_vencimento,
        p_ativo: input.ativo,
        p_parcelas_pagas: input.parcelas_pagas,
        p_quantidade_parcelas: input.quantidade_parcelas,
      })
    : await supabase.rpc("fn_upsert_divida", paramsRpc(input, id));

  if (error) {
    if (error.code === "P0002") {
      throw new DividaError("Dívida não encontrada", 404);
    }
    // 22023 — regra de negócio da RPC com mensagem já em pt-BR (RF16-RF18).
    if (error.code === "22023") {
      throw new DividaError(error.message, 409);
    }
    throw new DividaError(ERRO_GENERICO_MSG, 503);
  }

  return gravarEssencial(DividaSchema.parse(data), input.essencial);
}

/**
 * Chama a função RPC `fn_quitar_antecipadamente_divida` (spec 023, ADR-001):
 * abate o valor declarado do saldo restante e, dentro da mesma transação de
 * banco, quita a dívida (RF03) ou recalcula parcela/quantidade conforme a
 * estratégia (RF05-RF09) — atomicamente, incluindo a confirmação da
 * transação quando `transacao_id` é informado (RF13).
 */
export async function quitarAntecipadamente(id: string, input: QuitacaoAntecipadaInput) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("fn_quitar_antecipadamente_divida", {
    p_divida_id: id,
    p_valor_abatido: input.valor,
    p_estrategia: input.estrategia ?? null,
    p_transacao_id: input.transacao_id ?? null,
  });

  if (error) {
    if (error.code === "P0002") {
      throw new DividaError(error.message, 404);
    }
    if (error.code === "22023") {
      throw new DividaError(error.message, 409);
    }
    throw new DividaError(ERRO_QUITACAO_MSG, 503);
  }

  return DividaSchema.parse(data);
}

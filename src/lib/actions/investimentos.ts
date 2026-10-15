import { calcularGuardado } from "@/lib/queries/investimentos";
import {
  ConfiguracaoInvestimentosSchema,
  ResgateSchema,
  type ConfiguracaoInvestimentosInput,
  type ResgateInput,
} from "@/lib/schemas/investimento.schema";
import { createClient } from "@/lib/supabase/server";

const ERRO_CONFIGURACAO_MSG =
  "Não foi possível salvar a configuração. Tente novamente.";
const ERRO_RESGATE_MSG = "Não foi possível salvar o resgate. Tente novamente.";

export class InvestimentoError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "InvestimentoError";
    this.status = status;
  }
}

async function usuarioAtual() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new InvestimentoError("Não autenticado", 401);
  return { supabase, user };
}

/**
 * Grava a configuração de Investimentos na linha única do usuário em
 * `configuracao_reserva` (spec 037, RF16, ADR-007); `meta_percentual` não é
 * tocada.
 */
export async function salvarConfiguracaoInvestimentos(input: ConfiguracaoInvestimentosInput) {
  const { supabase, user } = await usuarioAtual();

  const { data, error } = await supabase
    .from("configuracao_reserva")
    .upsert(
      { ...input, user_id: user.id, updated_at: new Date().toISOString() },
      { onConflict: "user_id" }
    )
    .select("saldo_inicial, meta_valor, verba_mensal, dia_inicio_ciclo")
    .single();

  if (error) throw new InvestimentoError(ERRO_CONFIGURACAO_MSG, 503);
  return ConfiguracaoInvestimentosSchema.parse(data);
}

/** Registra um resgate, sem transação (spec 037, RF08/RF09, ADR-002). */
export async function criarResgate(input: ResgateInput) {
  const guardado = await calcularGuardado();
  if (input.valor > guardado) {
    throw new InvestimentoError("Resgate maior que o valor guardado", 422);
  }

  const { supabase, user } = await usuarioAtual();
  const { data, error } = await supabase
    .from("resgates_investimento")
    .insert({ ...input, descricao: input.descricao || null, user_id: user.id })
    .select("id, data, valor, descricao, created_at")
    .single();

  if (error) throw new InvestimentoError(ERRO_RESGATE_MSG, 503);
  return ResgateSchema.parse(data);
}

/** Exclui um resgate, restaurando o guardado (spec 037, RF10). */
export async function excluirResgate(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resgates_investimento")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) throw new InvestimentoError(ERRO_RESGATE_MSG, 503);
  if (!data || data.length === 0) throw new InvestimentoError("Resgate não encontrado", 404);
}

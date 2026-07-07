import { addDays, format, parseISO } from "date-fns";

import { PjTaxConfigSchema, type PjTaxConfigInput } from "@/lib/schemas/pj-tax-config.schema";
import { createClient } from "@/lib/supabase/server";

const ERRO_GENERICO_MSG =
  "Não foi possível salvar a configuração tributária. Tente novamente.";

const COLUNAS =
  "id, vigencia_inicio, vigencia_fim, inss_percentual, simples_percentual, valor_prolabore, created_at";

export class PjTaxConfigError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "PjTaxConfigError";
    this.status = status;
  }
}

/** "Hoje" no timezone fixo do produto (RNF03), independente do timezone do servidor. */
function hojeSaoPaulo(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/**
 * Registra uma nova vigência tributária (ADR-002, spec 003): o client só
 * envia os percentuais; esta função decide a data. Se já existe uma
 * vigência vigente, fecha-a hoje e abre a nova amanhã (RF08) — a
 * `vigencia_inicio` do input é ignorada nesse caso. Se não existir nenhuma
 * vigência (primeiro cadastro), usa a `vigencia_inicio` escolhida pelo
 * usuário (RF09).
 *
 * Fechar a vigência atual e inserir a nova são duas operações sequenciais,
 * não uma transação Postgres — aceitável dado o volume baixo e uso pessoal
 * sem concorrência (ver Riscos, spec 003).
 */
export async function criarNovaVigenciaTributaria(input: PjTaxConfigInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new PjTaxConfigError("Não autenticado", 401);
  }

  const { data: vigenteAtual, error: erroConsulta } = await supabase
    .from("pj_tax_config")
    .select("id")
    .is("vigencia_fim", null)
    .maybeSingle();

  if (erroConsulta) {
    throw new PjTaxConfigError(ERRO_GENERICO_MSG, 503);
  }

  let vigenciaInicio: string;

  if (vigenteAtual) {
    const hoje = hojeSaoPaulo();

    const { error: erroFechamento } = await supabase
      .from("pj_tax_config")
      .update({ vigencia_fim: hoje })
      .eq("id", vigenteAtual.id);

    if (erroFechamento) {
      throw new PjTaxConfigError(ERRO_GENERICO_MSG, 503);
    }

    vigenciaInicio = format(addDays(parseISO(hoje), 1), "yyyy-MM-dd");
  } else {
    if (!input.vigencia_inicio) {
      throw new PjTaxConfigError(
        "Informe a data de início da primeira vigência",
        400
      );
    }
    vigenciaInicio = input.vigencia_inicio;
  }

  const { data, error } = await supabase
    .from("pj_tax_config")
    .insert({
      user_id: user.id,
      vigencia_inicio: vigenciaInicio,
      vigencia_fim: null,
      inss_percentual: input.inss_percentual,
      simples_percentual: input.simples_percentual,
      valor_prolabore: input.valor_prolabore,
    })
    .select(COLUNAS)
    .single();

  if (error) {
    throw new PjTaxConfigError(ERRO_GENERICO_MSG, 503);
  }

  return PjTaxConfigSchema.parse(data);
}

/**
 * Corrige os valores da vigência atual (`vigencia_fim IS NULL`) sem mexer
 * em `vigencia_inicio` — para erro de digitação logo após criar, não para
 * mudar quando a vigência passou a valer. `vigencia_inicio` do input é
 * sempre ignorada aqui (spec 005).
 */
export async function atualizarVigenciaAtual(input: PjTaxConfigInput) {
  const supabase = await createClient();

  const { data: vigenteAtual, error: erroConsulta } = await supabase
    .from("pj_tax_config")
    .select("id")
    .is("vigencia_fim", null)
    .maybeSingle();

  if (erroConsulta) {
    throw new PjTaxConfigError(ERRO_GENERICO_MSG, 503);
  }

  if (!vigenteAtual) {
    throw new PjTaxConfigError("Nenhuma vigência atual para editar", 404);
  }

  const { data, error } = await supabase
    .from("pj_tax_config")
    .update({
      inss_percentual: input.inss_percentual,
      simples_percentual: input.simples_percentual,
      valor_prolabore: input.valor_prolabore,
    })
    .eq("id", vigenteAtual.id)
    .select(COLUNAS)
    .single();

  if (error) {
    throw new PjTaxConfigError(ERRO_GENERICO_MSG, 503);
  }

  return PjTaxConfigSchema.parse(data);
}

/**
 * Exclui a vigência atual e reabre a anterior (a de `vigencia_fim` mais
 * recente entre as fechadas), funcionando como "desfazer" a última
 * criação/atualização. Sem vigência anterior, o app volta ao estado
 * "nenhuma vigência configurada" (spec 005).
 */
export async function excluirVigenciaAtual() {
  const supabase = await createClient();

  const { data: vigenteAtual, error: erroConsulta } = await supabase
    .from("pj_tax_config")
    .select("id")
    .is("vigencia_fim", null)
    .maybeSingle();

  if (erroConsulta) {
    throw new PjTaxConfigError(ERRO_GENERICO_MSG, 503);
  }

  if (!vigenteAtual) {
    throw new PjTaxConfigError("Nenhuma vigência atual para excluir", 404);
  }

  const { error: erroExclusao } = await supabase
    .from("pj_tax_config")
    .delete()
    .eq("id", vigenteAtual.id);

  if (erroExclusao) {
    throw new PjTaxConfigError(ERRO_GENERICO_MSG, 503);
  }

  const { data: anterior, error: erroConsultaAnterior } = await supabase
    .from("pj_tax_config")
    .select("id")
    .not("vigencia_fim", "is", null)
    .order("vigencia_fim", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (erroConsultaAnterior) {
    throw new PjTaxConfigError(ERRO_GENERICO_MSG, 503);
  }

  if (!anterior) {
    return null;
  }

  const { data, error } = await supabase
    .from("pj_tax_config")
    .update({ vigencia_fim: null })
    .eq("id", anterior.id)
    .select(COLUNAS)
    .single();

  if (error) {
    throw new PjTaxConfigError(ERRO_GENERICO_MSG, 503);
  }

  return PjTaxConfigSchema.parse(data);
}

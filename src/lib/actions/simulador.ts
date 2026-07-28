import { listarDividas } from "@/lib/queries/dividas";
import { listarFontesRenda } from "@/lib/queries/fontes-renda";
import { buscarCenarioComAlteracoes, contarCenarios } from "@/lib/queries/simulador";
import {
  CenarioSchema,
  LIMITE_CENARIOS,
  type CenarioAtualizarInput,
  type CenarioComAlteracoes,
} from "@/lib/schemas/simulador.schema";
import { createClient } from "@/lib/supabase/server";

const ERRO_GENERICO_MSG = "Não foi possível salvar o cenário. Tente novamente.";

export class SimuladorError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "SimuladorError";
    this.status = status;
  }
}

async function usuarioAutenticado() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new SimuladorError("Não autenticado", 401);
  return { supabase, user };
}

/** Cria um cenário vazio, respeitando o limite de 10 por usuário (RF01/RF02). */
export async function criarCenario(nome: string) {
  const { supabase, user } = await usuarioAutenticado();

  const quantidadeAtual = await contarCenarios();
  if (quantidadeAtual >= LIMITE_CENARIOS) {
    throw new SimuladorError(
      `Limite de ${LIMITE_CENARIOS} cenários atingido — exclua algum cenário existente antes de criar um novo.`,
      409
    );
  }

  const { data, error } = await supabase
    .from("simulador_cenarios")
    .insert({ user_id: user.id, nome })
    .select("id, nome, criado_em, atualizado_em")
    .single();

  if (error) {
    console.error("[simulador] falha ao criar cenário:", error);
    throw new SimuladorError(ERRO_GENERICO_MSG, 503);
  }
  return CenarioSchema.parse(data);
}

/**
 * Garante que toda alteração "quitação de dívida real" referencia uma
 * dívida ativa do próprio usuário (RF13) — RLS já impede referenciar uma
 * dívida de outro usuário (não seria encontrada em `listarDividas`).
 */
async function validarDividasReferenciadas(input: CenarioAtualizarInput) {
  const idsReferenciados = input.alteracoes
    .filter((a) => a.tipo === "quitacao_divida")
    .map((a) => a.divida_id);

  if (idsReferenciados.length === 0) return;

  const dividas = await listarDividas();
  const idsAtivos = new Set(dividas.filter((d) => d.ativo).map((d) => d.id));

  for (const id of idsReferenciados) {
    if (!idsAtivos.has(id)) {
      throw new SimuladorError(
        "Uma das dívidas selecionadas para quitação hipotética está inativa ou não existe.",
        400
      );
    }
  }
}

/**
 * Garante que toda alteração "informar renda" referencia uma fonte de
 * renda ativa do próprio usuário — mesmo princípio do RF13, aplicado a
 * `income_sources`.
 */
async function validarFontesReferenciadas(input: CenarioAtualizarInput) {
  const idsReferenciados = input.alteracoes
    .filter((a) => a.tipo === "informar_renda")
    .map((a) => a.fonte_id);

  if (idsReferenciados.length === 0) return;

  const fontes = await listarFontesRenda();
  const idsAtivos = new Set(fontes.filter((f) => f.ativo).map((f) => f.id));

  for (const id of idsReferenciados) {
    if (!idsAtivos.has(id)) {
      throw new SimuladorError(
        "Uma das fontes de renda selecionadas para informar valor está inativa ou não existe.",
        400
      );
    }
  }
}

/**
 * Substitui nome e alterações por completo (ADR desta spec: sem CRUD
 * granular por alteração) — sem função RPC, já que nenhuma escrita do
 * Simulador precisa sincronizar `transactions`/`dividas` reais (ADR desta
 * spec).
 */
export async function atualizarCenario(
  id: string,
  input: CenarioAtualizarInput
): Promise<CenarioComAlteracoes> {
  const { supabase, user } = await usuarioAutenticado();

  const existente = await buscarCenarioComAlteracoes(id);
  if (!existente) throw new SimuladorError("Cenário não encontrado", 404);

  await validarDividasReferenciadas(input);
  await validarFontesReferenciadas(input);

  const { error: erroUpdate } = await supabase
    .from("simulador_cenarios")
    .update({ nome: input.nome, atualizado_em: new Date().toISOString() })
    .eq("id", id);
  if (erroUpdate) {
    console.error("[simulador] falha ao atualizar nome do cenário:", erroUpdate);
    throw new SimuladorError(ERRO_GENERICO_MSG, 503);
  }

  const { error: erroDelete } = await supabase
    .from("simulador_alteracoes")
    .delete()
    .eq("cenario_id", id);
  if (erroDelete) {
    console.error("[simulador] falha ao limpar alterações do cenário:", erroDelete);
    throw new SimuladorError(ERRO_GENERICO_MSG, 503);
  }

  if (input.alteracoes.length > 0) {
    const linhas = input.alteracoes.map((alteracao) => ({
      cenario_id: id,
      user_id: user.id,
      tipo: alteracao.tipo,
      mes_inicio: alteracao.mes_inicio,
      nome: "nome" in alteracao ? alteracao.nome : null,
      valor_parcela: alteracao.tipo === "nova_divida" ? alteracao.valor_parcela : null,
      quantidade_parcelas:
        alteracao.tipo === "nova_divida" ? alteracao.quantidade_parcelas : null,
      divida_id: alteracao.tipo === "quitacao_divida" ? alteracao.divida_id : null,
      fonte_id: alteracao.tipo === "informar_renda" ? alteracao.fonte_id : null,
      tipo_transacao: alteracao.tipo === "item_generico" ? alteracao.tipo_transacao : null,
      valor:
        alteracao.tipo === "item_generico" || alteracao.tipo === "informar_renda"
          ? alteracao.valor
          : null,
      recorrencia: alteracao.tipo === "item_generico" ? alteracao.recorrencia : null,
      mes_fim: alteracao.tipo === "item_generico" ? alteracao.mes_fim : null,
    }));

    const { error: erroInsert } = await supabase.from("simulador_alteracoes").insert(linhas);
    if (erroInsert) {
      console.error("[simulador] falha ao inserir alterações do cenário:", erroInsert);
      throw new SimuladorError(ERRO_GENERICO_MSG, 503);
    }
  }

  const resultado = await buscarCenarioComAlteracoes(id);
  if (!resultado) throw new SimuladorError("Cenário não encontrado", 404);
  return resultado;
}

export async function excluirCenario(id: string): Promise<void> {
  const { supabase } = await usuarioAutenticado();

  const { error } = await supabase.from("simulador_cenarios").delete().eq("id", id);
  if (error) {
    console.error("[simulador] falha ao excluir cenário:", error);
    throw new SimuladorError(ERRO_GENERICO_MSG, 503);
  }
}

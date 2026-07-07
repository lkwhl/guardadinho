import Anthropic from "@anthropic-ai/sdk";

import type { ResumoMensal } from "@/lib/queries/projecao";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const formatterPercentual = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 0,
});

const ERRO_GENERICO_MSG =
  "Não foi possível gerar a análise agora. Tente novamente.";

export class AnaliseIAError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AnaliseIAError";
    this.status = status;
  }
}

function montarPrompt(resumo: ResumoMensal): string {
  const saldoTexto = resumo.saldo_por_mes
    .map(
      (s) =>
        `- ${s.mes_referencia}: receita líquida ${formatterMoeda.format(s.receita)}, despesa ${formatterMoeda.format(s.despesa)}, saldo ${formatterMoeda.format(s.saldo)}`
    )
    .join("\n");

  const variacaoTexto =
    resumo.variacao_por_categoria.length > 0
      ? resumo.variacao_por_categoria
          .map(
            (v) =>
              `- ${v.categoria_nome}: ${formatterMoeda.format(v.valor_atual)}` +
              (v.variacao_percentual !== null
                ? ` (${formatterPercentual.format(v.variacao_percentual)} vs. média móvel dos 3 meses anteriores)`
                : " (sem histórico real suficiente para comparar)")
          )
          .join("\n")
      : "Nenhuma despesa registrada no mês mais recente.";

  return `Você é um assistente financeiro para um usuário PJ (Microempresa/Simples Nacional). Analise os dados abaixo e escreva de 2 a 4 parágrafos, em português, sobre a saúde financeira projetada, tendências de gasto e o que merece atenção. Baseie-se ESTRITAMENTE nos números fornecidos — nunca invente valores que não estejam listados aqui.

Saldo projetado por mês (receita líquida menos despesas):
${saldoTexto}

Variação de gastos por categoria no mês mais recente comparado à média móvel dos 3 meses anteriores:
${variacaoTexto}`;
}

/**
 * Gera uma análise textual em português a partir do resumo mensal já
 * calculado (RF03-RF05, spec 006). Chamada única ao Claude, sem tools,
 * sem histórico de conversa, sem streaming (ADR-001/ADR-002) — a tarefa é
 * bem especificada e a resposta é um texto curto.
 */
export async function gerarAnaliseIA(resumo: ResumoMensal): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new AnaliseIAError(ERRO_GENERICO_MSG, 503);
  }

  const client = new Anthropic({ apiKey });

  let response;
  try {
    response = await client.messages.create({
      model: "claude-opus-4-8",
      max_tokens: 4096,
      thinking: { type: "adaptive" },
      messages: [{ role: "user", content: montarPrompt(resumo) }],
    });
  } catch {
    throw new AnaliseIAError(ERRO_GENERICO_MSG, 503);
  }

  const blocoTexto = response.content.find((bloco) => bloco.type === "text");
  if (!blocoTexto || blocoTexto.type !== "text") {
    throw new AnaliseIAError(ERRO_GENERICO_MSG, 503);
  }

  return blocoTexto.text;
}

import { z } from "zod";

const MES_REGEX = /^\d{4}-\d{2}$/;
const mesSchema = (mensagem: string) => z.string().regex(MES_REGEX, mensagem);

export const CenarioNomeInputSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome do cenário"),
});

export type CenarioNomeInput = z.infer<typeof CenarioNomeInputSchema>;

/**
 * Quatro tipos de alteração dentro de um cenário, cada um com seu próprio
 * mês de início. Três são hipotéticas e sem categoria obrigatória (nova
 * dívida, quitação, item genérico — nunca viram uma linha real em
 * `dividas`/`recurring_rules`). A quarta ("informar_renda") não é uma
 * hipótese — corrige uma lacuna real: uma fonte de renda variável sem
 * histórico confirmado entra com valor 0 na baseline; esta alteração
 * complementa esse valor para toda a projeção (real e cenário), seguindo
 * o mesmo bruto/líquido da fonte referenciada.
 */
export const NovaDividaAlteracaoInputSchema = z.object({
  tipo: z.literal("nova_divida"),
  mes_inicio: mesSchema("Informe o mês de início"),
  nome: z.string().trim().min(1, "Informe o nome da dívida hipotética"),
  valor_parcela: z
    .number("Informe o valor da parcela")
    .positive("Informe um valor maior que zero"),
  quantidade_parcelas: z
    .number("Informe a quantidade de parcelas")
    .int("Informe um número inteiro de parcelas")
    .min(1, "Informe ao menos 1 parcela"),
});

export const QuitacaoDividaAlteracaoInputSchema = z.object({
  tipo: z.literal("quitacao_divida"),
  mes_inicio: mesSchema("Informe o mês em que a dívida deixa de pesar"),
  divida_id: z.string().min(1, "Selecione a dívida a quitar"),
});

/**
 * `valor` segue a mesma regra da fonte referenciada (`income_sources`):
 * para `tipo = nota_fiscal`, é o valor BRUTO (o cálculo de INSS/Simples via
 * `pj_tax_config` vigente é aplicado no motor de projeção, igual à fonte
 * real); para os demais tipos (mei/outro/clt), é o valor já LÍQUIDO.
 */
export const InformarRendaAlteracaoInputSchema = z.object({
  tipo: z.literal("informar_renda"),
  mes_inicio: mesSchema("Informe o mês de início"),
  fonte_id: z.string().min(1, "Selecione a fonte de renda"),
  valor: z.number("Informe o valor").positive("Informe um valor maior que zero"),
});

const ItemGenericoAlteracaoShapeSchema = z.object({
  tipo: z.literal("item_generico"),
  mes_inicio: mesSchema("Informe o mês de início"),
  nome: z.string().trim().min(1, "Informe o nome do item"),
  tipo_transacao: z.enum(["receita", "despesa"], "Selecione receita ou despesa"),
  valor: z.number("Informe o valor").positive("Informe um valor maior que zero"),
  recorrencia: z.enum(["unico", "recorrente"], "Selecione pontual ou recorrente"),
  mes_fim: mesSchema("Informe um mês válido").nullable(),
});

/**
 * `discriminatedUnion` exige membros `ZodObject` puros (sem `.refine`) para
 * extrair o discriminador estaticamente — as regras de `mes_fim` do item
 * genérico são validadas depois, sobre a união já resolvida.
 */
const AlteracaoInputUnionSchema = z.discriminatedUnion("tipo", [
  NovaDividaAlteracaoInputSchema,
  QuitacaoDividaAlteracaoInputSchema,
  InformarRendaAlteracaoInputSchema,
  ItemGenericoAlteracaoShapeSchema,
]);

export const AlteracaoInputSchema = AlteracaoInputUnionSchema.refine(
  (data) => data.tipo !== "item_generico" || data.recorrencia === "recorrente" || data.mes_fim === null,
  { message: "Mês de término só se aplica a um item recorrente", path: ["mes_fim"] }
).refine(
  (data) =>
    data.tipo !== "item_generico" || data.mes_fim === null || data.mes_fim >= data.mes_inicio,
  {
    message: "O mês de término deve ser igual ou posterior ao mês de início",
    path: ["mes_fim"],
  }
);

export type AlteracaoInput = z.infer<typeof AlteracaoInputSchema>;

/**
 * `PATCH /api/simulador/cenarios/[id]` substitui nome e alterações por
 * completo a cada edição (ADR desta spec: sem CRUD granular por alteração,
 * volume baixo por cenário).
 */
export const CenarioAtualizarInputSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome do cenário"),
  alteracoes: z.array(AlteracaoInputSchema),
});

export type CenarioAtualizarInput = z.infer<typeof CenarioAtualizarInputSchema>;

const AlteracaoBaseSchema = z.object({
  id: z.string(),
  cenario_id: z.string(),
});

export const AlteracaoSchema = z.discriminatedUnion("tipo", [
  NovaDividaAlteracaoInputSchema.extend(AlteracaoBaseSchema.shape),
  QuitacaoDividaAlteracaoInputSchema.extend(AlteracaoBaseSchema.shape),
  InformarRendaAlteracaoInputSchema.extend(AlteracaoBaseSchema.shape),
  ItemGenericoAlteracaoShapeSchema.extend(AlteracaoBaseSchema.shape),
]);

export type Alteracao = z.infer<typeof AlteracaoSchema>;

export const CenarioSchema = z.object({
  id: z.string(),
  nome: z.string(),
  criado_em: z.string(),
  atualizado_em: z.string(),
});

export type Cenario = z.infer<typeof CenarioSchema>;

export interface CenarioResumo extends Cenario {
  quantidade_alteracoes: number;
}

/**
 * Limite de cenários salvos por usuário (RF02). Definido aqui (não em
 * `lib/queries/simulador.ts`) porque este arquivo não depende de
 * `next/headers` — pode ser importado direto por Client Components (ex.:
 * a página de listagem) sem arrastar o client Supabase de servidor para o
 * bundle do client.
 */
export const LIMITE_CENARIOS = 10;

export interface CenarioComAlteracoes {
  cenario: Cenario;
  alteracoes: Alteracao[];
}

/** Horizonte de exibição de 1 a 10 anos (12 a 120 meses), RF12. Padrão: 1 ano. */
export const HorizonteMesesQuerySchema = z.coerce
  .number()
  .int("Informe um número inteiro de meses")
  .min(12, "Informe um horizonte entre 12 e 120 meses")
  .max(120, "Informe um horizonte entre 12 e 120 meses")
  .default(12);


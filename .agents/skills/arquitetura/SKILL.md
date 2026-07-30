---
name: arquitetura
description: >-
  Estrutura de pastas, camadas e fluxo de dados do Guardadinho (Next.js App
  Router + Route Handlers + Supabase). Use ao criar ou mover arquivos em
  src/app ou src/lib, ao decidir onde colocar uma query, um schema zod ou uma
  chamada de mutation, ou ao adicionar uma nova rota/endpoint. Não use para
  detalhes de nomenclatura (ver skill convencoes) nem para regras de negócio
  de projeção financeira (ver skill projecao-financeira).
---

# Arquitetura

## Visão geral

O projeto organiza `src/lib/` **por tipo técnico**, não por domínio/feature
(ADR-004 em `.spec/prd.md`). Toda mutation passa por Route Handlers
(`app/api/.../route.ts`), nunca por Server Actions — o client consome esses
endpoints via TanStack Query.

## Estrutura de pastas

```
src/
  app/
    (dashboard)/            # rotas autenticadas, agrupadas por layout
      page.tsx              # dashboard de projeção
      transacoes/page.tsx
      regras/page.tsx
    api/
      transacoes/route.ts   # GET/POST de transactions
      projecao/route.ts     # POST — materializa projeção de N meses
      regras/route.ts
    login/page.tsx
    layout.tsx
  lib/
    queries/                # leitura — funções que chamam o client Supabase
      transacoes.ts
      projecao.ts
    schemas/                # zod — compartilhado entre form e Route Handler
      transacao.schema.ts
      recurring-rule.schema.ts
    actions/                # escrita — funções chamadas pelos Route Handlers
      criar-transacao.ts
      materializar-projecao.ts
    supabase/
      client.ts              # client browser
      server.ts               # client server (cookies/SSR)
  components/
    ui/                      # shadcn/ui
    dashboard/
    forms/
```

## Regras (faça)

- Toda leitura de dado vive em `lib/queries/`, retornando tipos derivados dos
  schemas zod (`z.infer<typeof Schema>`).

  ```ts
  // lib/queries/transacoes.ts
  export async function listarTransacoes(mesReferencia: string) {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .eq("mes_referencia", mesReferencia);
    if (error) throw error;
    return z.array(TransacaoSchema).parse(data);
  }
  ```

- Toda escrita vive em `lib/actions/` e é chamada **apenas** de dentro de um
  Route Handler — nunca direto de um Client Component.

  ```ts
  // app/api/transacoes/route.ts
  export async function POST(request: Request) {
    const body = TransacaoInputSchema.parse(await request.json());
    const transacao = await criarTransacao(body);
    return Response.json(transacao);
  }
  ```

- O client React consome os Route Handlers via TanStack Query — nunca chama
  o client Supabase direto de um componente (ver skill `tecnologias/tanstack`).
- Schemas zod em `lib/schemas/` são a única fonte de validação, usados tanto
  no `react-hook-form` (client) quanto no Route Handler (server).
- Quando uma mutation em `lib/actions/` precisa de atomicidade real entre
  mais de uma tabela (ex.: gravar uma `recurring_rule`/`divida` e
  materializar/propagar `transactions` na mesma operação), chame uma
  função RPC do Postgres via `supabase.rpc(...)` a partir do Route
  Handler, em vez de múltiplas chamadas `insert`/`update` sequenciais no
  client Supabase (JS) — que não garante rollback entre elas. Padrão
  detalhado na skill `database` (ADR-057, ADR-060, ADR-080 em
  `.spec/prd.md`).
- Exceção deliberada ao padrão "POST = mutation": `POST
  /api/simulador/projecao` não grava nada — recebe uma lista de alterações
  hipotéticas e um horizonte no corpo (grande/estruturado demais para query
  string) e responde com o cálculo, sem tocar em `lib/actions/` (ADR-103 em
  `.spec/prd.md`). Use `POST` sem `actions/` só quando o motivo for
  exatamente esse (payload complexo de um cálculo sem persistência) — não
  como atalho geral para evitar a separação `queries/`/`actions/`.

## Anti-padrões (não faça)

- Não crie Server Actions (`"use server"`) para mutations — a decisão do
  projeto é Route Handlers + TanStack Query, para manter um único padrão de
  data fetching client-side.
- Não organize `lib/` por domínio (`lib/recurring-rules/`,
  `lib/projection/`) — a convenção deste projeto é por tipo técnico. Se um
  domínio crescer muito, revise esta skill antes de mudar a convenção.
- Não chame o client Supabase diretamente de um Client Component — sempre
  passe por um Route Handler, mesmo para leituras simples.

## Referências

- PRD: `.spec/prd.md` → ADR-004, ADR-103
- Skills relacionadas: `.agents/skills/convencoes/`,
  `.agents/skills/tecnologias/nextjs/`, `.agents/skills/tecnologias/tanstack/`

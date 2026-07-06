---
name: seguranca
description: >-
  Autenticação, autorização e validação de input do Guardadinho. Use ao
  implementar login, ao escrever ou revisar RLS policies do Supabase, ao
  validar dados de entrada em forms/Route Handlers, ou ao lidar com
  segredos/env vars. Não use para modelagem de schema (ver skill database).
---

# Segurança

## Visão geral

Guardadinho é um app de uso pessoal (um único usuário na V1), mas trata
dados financeiros — autenticação real e RLS são obrigatórios desde o
início, mesmo sem exigência formal de LGPD (ver `.spec/prd.md` → ADR-003).

## Regras (faça)

- Autentique via Supabase Auth, método **email/senha**, sem tela de
  cadastro público — o usuário é criado manualmente no painel do Supabase.
- Toda tabela de domínio DEVE ter uma policy de RLS restringindo por
  `user_id = auth.uid()`, tanto para `select` quanto para `insert`/`update`/
  `delete`.

  ```sql
  create policy "usuario_ve_proprios_dados"
    on transactions for select
    using (user_id = auth.uid());

  create policy "usuario_escreve_proprios_dados"
    on transactions for insert
    with check (user_id = auth.uid());
  ```

- Valide **todo** input externo (body de Route Handler, dados de form) com
  o schema zod correspondente antes de qualquer escrita no banco — nunca
  confie em dado vindo do client.

  ```ts
  export async function POST(request: Request) {
    const parsed = TransacaoInputSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ error: "Dados inválidos" }, { status: 400 });
    }
    // ...
  }
  ```

- Trate falha de RLS ou de autenticação como erro esperado, propagando uma
  mensagem genérica ao usuário (ver skill `convencoes`) e redirecionando
  para login quando a sessão expirar (RF07 em `.spec/prd.md`).
- Mantenha segredos apenas em variáveis de ambiente, nunca hardcoded.
  `.env.example` documenta as chaves esperadas sem valores reais; `.env*`
  já está no `.gitignore`.
- Registre auditoria básica (quem, o quê, quando) nas escritas em
  `recurring_rules`, `income_sources`, `pj_tax_config` e `transactions`
  (RF09) — ex.: colunas `created_at`/`updated_at` e, se necessário, uma
  tabela de log simples.

## Anti-padrões (não faça)

- Não crie uma tabela sem RLS habilitado, mesmo que "seja só para você" —
  é a única camada de isolamento entre usuários quando o app crescer.
- Não confie em validação apenas no client — o Route Handler deve validar
  de novo com o mesmo schema zod, já que qualquer client pode ser
  contornado.
- Não implemente rate limiting, CAPTCHA ou proteção anti-abuso nesta fase —
  decisão explícita do usuário, dado que há um único usuário autenticado
  (ver `.spec/prd.md` → Restrições). Não adicione por conta própria.
- Não exponha `error.message` do Supabase/Postgres direto na resposta da
  API ou na UI.

## Referências

- PRD: `.spec/prd.md` → Restrições, RF07, RF08, RF09, ADR-003
- Skills relacionadas: `.agents/skills/database/`,
  `.agents/skills/tecnologias/supabase/`

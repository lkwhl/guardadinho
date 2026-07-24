---
name: supabase
description: >-
  Uso do client Supabase (Postgres + Auth + RLS) no Guardadinho, incluindo
  diferença entre client de browser e de servidor. Use ao configurar auth,
  ao criar um client Supabase novo, ou ao decidir se uma query roda no
  server ou no browser. Para RLS policies e regras de segurança, ver skill
  seguranca; para schema, ver skill database.
---

# Supabase

## Visão geral

Supabase fornece Postgres + Auth + RLS. O projeto usa Auth via email/senha
com cadastro público aberto (ver `.spec/prd.md` → ADR-003) e todo acesso a
dado passa pelo servidor (Route Handlers), nunca por um client Supabase
direto no browser.

## Regras (faça)

- Use dois clients distintos: um para Route Handlers (server, ciente de
  cookies de sessão) e, se necessário para o fluxo de login/logout, um
  client de browser mínimo.

  ```ts
  // lib/supabase/server.ts
  import { createServerClient } from "@supabase/ssr";
  import { cookies } from "next/headers";

  export async function createClient() {
    const cookieStore = await cookies();
    return createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } }
    );
  }
  ```

- Sempre use a **anon key** (`NEXT_PUBLIC_SUPABASE_ANON_KEY`) combinada com
  RLS — não use a service role key para contornar RLS nas rotas normais do
  app; ela quebraria o isolamento por `user_id` que o projeto depende.
- Trate erros do client Supabase (`{ data, error }`) explicitamente em toda
  query/mutation — nunca ignore `error` silenciosamente.

  ```ts
  const { data, error } = await supabase.from("transactions").insert(payload);
  if (error) throw new TransacaoError(error.message);
  ```

- Redirecione para `/login` quando `supabase.auth.getUser()` retornar sem
  sessão válida, em vez de deixar a página renderizar vazia (RF07).

## Anti-padrões (não faça)

- Não use a service role key no código do app (fora de scripts
  administrativos pontuais, se algum dia forem necessários) — ela
  ignora RLS por completo.
- Não instancie o client Supabase dentro de um Client Component para
  buscar dado direto do browser — toda leitura/escrita passa por um Route
  Handler (ver skill `arquitetura`).
- Não capture e re-lance o erro do Supabase com a mensagem original para o
  usuário final — traduza para uma mensagem genérica (ver skill
  `convencoes` e `seguranca`).

## Referências

- PRD: `.spec/prd.md` → Stack técnica, RF07, RF08
- Skills relacionadas: `.agents/skills/seguranca/`,
  `.agents/skills/database/`, `.agents/skills/arquitetura/`

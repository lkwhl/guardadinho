---
name: nextjs
description: >-
  Idioms e breaking changes do Next.js 16.2.10 (App Router) usado no
  Guardadinho. Use ao criar rotas, layouts, Route Handlers, ao lidar com
  Server/Client Components, cache, ou qualquer API do Next.js que possa ter
  mudado versus versões anteriores. Não use para regras de organização de
  pastas do projeto (ver skill arquitetura, que é específica deste repo).
---

# Next.js 16 (App Router)

## Visão geral

O projeto usa Next.js **16.2.10**, não 15 — o `AGENTS.md` da raiz já avisa
que esta versão tem breaking changes vs. o que está no treinamento da IA.

## Regras (faça)

- **Sempre** consulte `node_modules/next/dist/docs/01-app/` antes de usar
  uma API do App Router que você não tenha confirmado nesta versão exata —
  especialmente `03-api-reference` para assinatura de `route.ts`, `cache`,
  `headers()`/`cookies()` (que podem ser assíncronas nesta versão) e
  convenções de metadata.
- Use Route Handlers (`app/api/.../route.ts`) para toda mutation e leitura
  que o client precisa via TanStack Query (ver skill `arquitetura` deste
  projeto — decisão explícita de não usar Server Actions).
- Trate `params`/`searchParams` de páginas e `cookies()`/`headers()` em
  Route Handlers como possivelmente assíncronos — confira a assinatura
  exata na doc local antes de assumir sync (comportamento mudou entre
  versões do App Router).
- Use Server Components por padrão para páginas; marque `"use client"`
  apenas nos componentes que realmente precisam de estado/interatividade
  (forms, gráficos Recharts, tabelas TanStack Table).
- Use `src/proxy.ts` (não `middleware.ts`) para lógica que roda antes da
  rota, com a função exportada chamada `proxy` (não `middleware`). Confirme
  qualquer rota nova que precise de proteção de sessão contra o `matcher`
  de `src/proxy.ts`.

## Anti-padrões (não faça)

- Não copie exemplos de Server Actions de tutoriais/treinamento — este
  projeto não usa Server Actions para mutations.
- Não assuma que uma API do App Router funciona igual ao Next.js 14/15 sem
  checar a doc local — o aviso em `AGENTS.md` existe porque já houve
  mudança de comportamento relevante nesta major.
- Não crie `middleware.ts` — a partir do Next.js 16 esse arquivo/nome de
  função é **deprecated**, renomeado para `proxy.ts`/`export function
  proxy()`. Já causou retrabalho na spec 001 (auth-login) por seguir
  treinamento desatualizado.
- Não use `next-pwa` para a camada PWA — o projeto usa Serwist (ver skill
  `tecnologias/pwa-serwist`) por bugs conhecidos do `next-pwa` com App
  Router.

## Referências

- Docs locais: `node_modules/next/dist/docs/01-app/`
- PRD: `.spec/prd.md` → Stack técnica
- Skills relacionadas: `.agents/skills/arquitetura/`,
  `.agents/skills/tecnologias/pwa-serwist/`

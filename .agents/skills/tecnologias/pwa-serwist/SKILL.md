---
name: pwa-serwist
description: >-
  Configuração PWA via Serwist no Guardadinho (App Router). Use ao mexer em
  service worker, manifest, cache offline, ou instalabilidade do PWA. Não
  use next-pwa neste projeto — ver anti-padrões abaixo.
---

# PWA — Serwist

## Visão geral

O projeto usa **Serwist**, não `next-pwa`, para a camada PWA — decisão
explícita registrada em `.spec/prd.md` por bugs conhecidos do `next-pwa`
com o App Router.

## Regras (faça)

- Configure o service worker via `@serwist/next`, com o entry point em
  `src/app/sw.ts` (ou local equivalente indicado na doc do Serwist para
  App Router).
- Mantenha o `manifest.json`/`manifest.webmanifest` em `public/` com
  `name`, `short_name`, `icons` e `start_url` coerentes com "Guardadinho".
- Trate o app como **shell-first**: cache de assets estáticos (JS/CSS,
  ícones) via Serwist; dados financeiros (transações, projeção) **não**
  devem ser servidos do cache do service worker — sempre buscar da rede,
  já que são dados que mudam e são sensíveis a estarem desatualizados.
- Teste a instalabilidade (Lighthouse PWA check) antes de considerar a
  configuração do PWA concluída — mas só rode isso mediante pedido
  explícito do usuário (ver restrição de nunca rodar build/dev sem pedido).

## Anti-padrões (não faça)

- Não instale ou configure `next-pwa` neste projeto — incompatibilidade
  conhecida com App Router foi o motivo da escolha por Serwist.
- Não configure cache agressivo (`NetworkOnly` seria mais seguro que
  `CacheFirst`) para as rotas `/api/transacoes`, `/api/projecao` e
  `/api/regras` — dado financeiro desatualizado no cache pode levar a
  decisão errada do usuário sobre quanto ele tem disponível.

## Referências

- PRD: `.spec/prd.md` → Stack técnica
- Skills relacionadas: `.agents/skills/tecnologias/nextjs/`

---
name: convencoes
description: >-
  Nomenclatura, formatação e idioms de código do Guardadinho. Use ao nomear
  tabelas, colunas, variáveis, arquivos, rotas ou branches, ao escrever
  mensagens de erro para o usuário, ou ao decidir se algo deve ficar em
  português ou inglês no código. Não use para decisões de estrutura de pastas
  (ver skill arquitetura).
---

# Convenções

## Visão geral

O projeto mantém a nomenclatura de dados em **português, `snake_case`**, do
banco até o código TypeScript — sem camada de tradução para camelCase/inglês.

## Regras (faça)

- Nomeie colunas, variáveis e propriedades de objetos de domínio em
  `snake_case`/português, espelhando o schema Supabase.

  ```ts
  // correto — espelha a coluna do banco
  const transacao = { categoria_id, mes_referencia, valor_liquido };
  ```

- Nomeie arquivos em `kebab-case` (`recurring-rule.schema.ts`,
  `criar-transacao.ts`), independente do idioma do conteúdo.
- Componentes React em `PascalCase` (`DashboardProjecao.tsx`), seguindo a
  convenção padrão do React/Next.js — não confundir com a regra de dados.
- Rotas de API em português, no plural, alinhadas às tabelas
  (`app/api/transacoes/`, `app/api/regras/`).
- Mensagens de erro voltadas ao usuário (toast) em português, direto ao
  ponto, sem stack trace nem termos técnicos do Postgres/Supabase.

  ```ts
  // correto
  toast.error("Não foi possível salvar a transação. Tente novamente.");

  // errado — expõe erro técnico do banco
  toast.error(error.message); // pode vazar "new row violates row-level security policy"
  ```

- Formatação de valores monetários e datas sempre em pt-BR
  (`Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })`,
  `date-fns/locale/pt-BR`).

## Anti-padrões (não faça)

- Não traduza nomes de campos de domínio para inglês/camelCase
  (`categoryId`, `referenceMonth`) — quebra o espelhamento direto com o
  banco e obriga uma camada de mapeamento desnecessária para este projeto.
- Não misture convenção de nomenclatura de arquivo (`kebab-case`) com nomes
  de componente (`PascalCase`) no mesmo identificador.
- Não exponha mensagens de erro cruas do Supabase/Postgres na UI — sempre
  traduza para uma mensagem genérica e amigável (ver skill `seguranca`).

## Referências

- PRD: `.spec/prd.md` → Modelo de dados
- Skills relacionadas: `.agents/skills/arquitetura/`,
  `.agents/skills/database/`

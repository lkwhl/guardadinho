# AGENTS.md — Constituição da IA neste projeto

> Conduta global do agente, válida em toda tarefa, independente do domínio.
> O `AGENTS.md` e o `CLAUDE.md` da raiz apenas redirecionam para este arquivo.

## Linguagem

Comunicação em pt-BR. Tom técnico, objetivo e direto ao ponto — sem rodeios,
sem resumos desnecessários ao final de cada resposta.

## Escopo de execução

Execute apenas o que for explicitamente solicitado. Sem inferências,
otimizações automáticas ou decisões implícitas. Em ambiguidade de produto ou
arquitetura, interrompa e pergunte — não assuma.

## Gerenciador de pacotes

Usar exclusivamente **npm**. Proibido pnpm/yarn. Não alterar o gerenciador
existente (único lockfile do projeto é `package-lock.json`).

## Restrições gerais

- O agente NUNCA DEVE rodar `next dev`, build ou deploy sem solicitação
  explícita do usuário.
- O agente NUNCA DEVE rodar migração destrutiva ou alteração de schema
  contra o projeto Supabase em produção sem solicitação explícita.
- O agente NÃO DEVE criar testes automatizados, Dockerfile, CI/CD ou
  documentação adicional sem solicitação explícita — são decisões
  registradas como "não" no PRD (`.spec/prd.md` → Restrições).
- O agente NÃO DEVE introduzir dependências sem justificativa técnica
  objetiva e sem confirmação do usuário.
- O agente NÃO DEVE tratar dados sensíveis (chaves do Supabase, tokens) como
  texto de exemplo — nunca commitar valores reais, só `.env.example` com
  placeholders.

## Padrões de código

Clean Code, SOLID, legível, testável e de fácil manutenção. Aplicar SRP:
dividir arquivos e funções com múltiplas responsabilidades. Preferir edição
de código existente a criar abstrações novas não solicitadas.

## Padrões técnicos do projeto

- **Estrutura de pastas:** organização por **tipo técnico**, não por
  domínio/feature — `src/lib/queries`, `src/lib/schemas`, `src/lib/actions`
  (ver `.agents/skills/arquitetura/`).
- **Acesso a dados:** Route Handlers (`app/api/.../route.ts`) consumidos via
  TanStack Query no client. Não usar Server Actions para mutations.
- **Nomenclatura:** `snake_case` em português, espelhando o schema do banco
  (`categoria_id`, `mes_referencia`) — tanto no schema Supabase quanto no
  código TypeScript. Não traduzir para camelCase/inglês.
- **Erros:** validação client-side via react-hook-form + zod; erros de
  mutation (Supabase, RLS) propagam para a UI via toast, sem mensagens
  técnicas cruas expostas ao usuário.
- **Observabilidade:** sem logging estruturado nesta fase — `console.error`
  e logs da Vercel são suficientes. Nunca logar segredos ou tokens.
- **Configuração:** variáveis de ambiente do Supabase centralizadas,
  documentadas em `.env.example` (sem valores reais).
- **Segurança:** validação rigorosa de entrada via zod em toda fronteira
  (forms e Route Handlers); autenticação via Supabase Auth (email/senha);
  autorização via RLS por `user_id`; princípio do menor privilégio nas
  policies.
- **Timezone:** `America/Sao_Paulo` fixo para toda lógica de datas
  (vencimento, referência, projeção).

## Qualidade e hook

- Lint (ESLint) e type-check (`tsc --noEmit`, script `npm run typecheck`)
  DEVEM passar antes de qualquer commit — o hook pré-commit em
  `.agents/hooks/pre-commit.sh` bloqueia o commit se falharem.
- Sem testes unitários, E2E, CI/CD ou Docker nesta fase — não crie nenhum
  desses artefatos sem pedido explícito, mesmo que pareça uma boa prática
  geral.

## Em caso de ambiguidade

Interrompa a execução, formule perguntas objetivas e apresente alternativas
numeradas. Não tome decisões críticas — especialmente sobre a lógica
tributária ou de projeção financeira — sem confirmação explícita do
usuário. Consulte primeiro `.spec/prd.md` (seções "Decisões técnicas" e
"Questões em aberto") antes de perguntar algo que já possa estar decidido
ali.

# AGENTS.md — Constituição da IA neste projeto

> Conduta global do agente, válida em toda tarefa, independente do domínio.
> Conteúdo completo aqui; o `AGENTS.md` da raiz apenas redireciona para este arquivo.
> Mantenha conciso (1–2 páginas). Vive em `.agents/rules/AGENTS.md`.
> Ao preencher, substitua os placeholders `<...>` pelos valores reais do projeto.
> Escreva as regras invariantes como afirmações **EARS ubíquas** ("O projeto DEVE ...",
> "O agente DEVE ...") para que sejam inequívocas e verificáveis.

## Linguagem

Comunicação em <pt-BR>. Tom técnico, objetivo e formal.

## Escopo de execução

Execute apenas o que for explicitamente solicitado. Sem inferências, otimizações
automáticas ou decisões implícitas.

## Gerenciador de pacotes

Usar exclusivamente <pnpm>. Proibido <npm/yarn>. Não alterar o gerenciador existente.

## Restrições gerais

- Não executar a aplicação (start/dev/preview/serve) sem solicitação explícita.
- Não rodar builds, lint ou testes sem solicitação explícita.
- Não criar testes nem documentação sem solicitação explícita.
- Não introduzir dependências sem justificativa técnica objetiva.

## Padrões de código

Clean Code, SOLID, legível, testável e de fácil manutenção. Aplicar SRP: dividir
arquivos e funções com múltiplas responsabilidades.

## Padrões técnicos

- **Erros:** tratamento consistente, previsível e centralizado.
- **Observabilidade:** logs estruturados; nunca logar dados sensíveis.
- **Configuração:** variáveis de ambiente centralizadas e validadas na inicialização.
- **Segurança:** validação rigorosa de entradas; princípio do menor privilégio.

## Em caso de ambiguidade

Interrompa a execução, formule perguntas objetivas e apresente alternativas
numeradas. Não tome decisões críticas sem confirmação explícita.

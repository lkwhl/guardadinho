# MCPs e dados externos — /sdd-analysis

Consulte MCPs na **Fase 5** quando o repositório sozinho **não** responde à pergunta.

## Quando usar MCP

| Necessidade | MCP típico | Exemplo de consulta |
|-------------|------------|---------------------|
| Schema/tabelas/constraints | postgres-*, sqlserver-* | "Quais FKs referenciam `orders`?" |
| Docs oficiais de lib/API | context7, firecrawl | "Como o SDK X trata retry?" |
| Estado de work items | azure-devops | "Há bug aberto sobre este módulo?" |
| Conteúdo web / changelog | firecrawl | "Breaking changes na v3?" |
| UI em runtime | cursor-ide-browser | "O botão X aparece na tela Y?" (só se pedido) |
| Componentes UI | shadcn | "Projeto já usa padrão Dialog?" |

## Quando **não** usar MCP

- Resposta já está no PRD, spec ou código local.
- Pergunta é puramente estrutural/arquitetural interna.
- MCP exigiria credencial ausente — declare limitação em vez de tentar contornar.

## Procedimento

1. **Descobrir** servidores em `mcps/<server>/tools/*.json` (workspace) ou lista do system prompt.
2. **Ler schema** da ferramenta antes de invocar (parâmetros obrigatórios).
3. **Autenticar** via `mcp_auth` somente se a chamada falhar por auth — uma vez por servidor.
4. **Consultar** com query mínima necessária; não extrair dados sensíveis desnecessários.
5. **Citar** no relatório: servidor, ferramenta, resultado resumido (sem dumps enormes).

## Segurança

- Nunca logar tokens, senhas, PII ou dumps completos de produção.
- Preferir metadados (nomes de colunas, counts, existência) a SELECT * em produção.
- Se MCP retornar dado sensível, resuma no relatório sem reproduzir valores.

## Falhas

| Situação | Ação no relatório |
|----------|-------------------|
| MCP indisponível | Seção "Lacunas" — análise limitada ao repo |
| Auth falhou | Informar; não simular resposta |
| Timeout / erro | Tentar alternativa (ex.: schema local em migrations) se existir |

## Integração com outras fontes

Cruze saída MCP com:

- Migrations / Prisma schema no repo
- Specs que definem contratos de API/dados
- Skill `database` do projeto

Conflito repo ↔ MCP live → documente como **drift operacional** ou **ambiente divergente**.

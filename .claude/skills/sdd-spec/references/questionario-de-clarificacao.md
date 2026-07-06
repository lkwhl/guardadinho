# Questionário de clarificação para specs de feature

Material de apoio obrigatório para a **Fase 3** do `SKILL.md`. Leia **na íntegra**
antes de formular a primeira pergunta ao usuário.

## Regra de ouro

**Perguntar é o trabalho principal desta fase; escrever a spec é consequência das
respostas.** Se você está preenchendo seções da spec antes da Rodada 7, está violando
o fluxo.

| | Sem contexto (feature isolada) | Com contexto (PRD + código) |
|---|-------------------------------|-----------------------------|
| Perguntas | Questionário completo por rodada | **Somente** itens **incertos** |
| Mínimo por rodada | 8 perguntas substantivas | Não há mínimo — evite redundância |
| PRD/código | Evidência parcial | Fonte de itens **certos** (com citação) |
| Rodada 7 | Confirmação do resumo | **Sempre** |

Regras comuns:

- **Proibido inferir** itens **incertos** (escopo novo, integração inédita, regra de
  negócio não documentada).
- **Proibido** criar o arquivo da spec (Fase 4) antes da Rodada 7 com confirmação explícita.
- Itens ★ **incertos** bloqueiam até resposta. Itens ★ **certos** no PRD/código **não**
  exigem pergunta nem confirmação redundante.
- Use **múltipla escolha** (`AskQuestion`) quando houver alternativas finitas.

### Critério de certeza (projeto com PRD/código)

**Certo — não perguntar** quando o PRD, specs irmãs ou código relevante definirem de
forma **unívoca** (cite arquivo e seção/trecho).

**Incerto — perguntar** quando:

- A feature introduz comportamento **novo** não coberto pelo PRD.
- PRD e código **divergem** ou são vagos sobre o ponto.
- Decisão de **escopo desta spec** (dentro/fora) não está explícita.
- Integração, dado sensível ou critério de aceitação **específico desta feature** ausente.

---

## Índice de rodadas

| Rodada | Tema | Bloqueante |
|--------|------|------------|
| 1 | Objetivo, contexto e escopo | ★ |
| 2 | Atores, personas e jornadas | ★ |
| 3 | Comportamento funcional e regras de negócio | ★ |
| 4 | Dados, integrações e contratos | ★ |
| 5 | RNF, segurança e cenários de exceção | ★ |
| 6 | Dependências, ADRs e critérios de aceitação | ★ |
| 7 | Confirmação final (resumo estruturado) | ★ |

**Com contexto:** rodadas 1–6 podem ser dispensadas se todos os ★ do tema estiverem
certos — percorra o checklist mesmo assim. **Sem contexto:** percorra todas as rodadas
com o mínimo de 8 perguntas. Após a Rodada 7, execute a Fase 4 e preencha a spec.

---

## Rodada 1 — Objetivo, contexto e escopo ★

**Objetivo da rodada:** definir o problema, o valor e os limites antes de qualquer
detalhe técnico.

1. ★ Qual **problema concreto** esta feature resolve? (uma frase, sem solução técnica)
2. ★ Por que **agora**? O que acontece se não for feita neste ciclo?
3. ★ Qual o **resultado de sucesso** em termos observáveis para o usuário final?
4. ★ Liste 3–5 comportamentos que estão **dentro do escopo** desta spec.
5. ★ Liste 3–5 comportamentos explicitamente **fora do escopo** (inclua tentações
   comuns que o time poderia pedir depois).
6. Esta feature é **MVP**, **incremento** de algo existente ou **refatoração**
   comportamental? O que já existe no produto/código que ela toca?
7. Há **prazo, release ou dependência de negócio** que limita o escopo?
8. Existe **spec ou RFC anterior** que esta feature substitui, estende ou contradiz?
9. Quem é o **dono de produto** ou referência para desempate de escopo?

**Gate:** não avance sem escopo dentro/fora explícito e objetivo ligado ao PRD.

---

## Rodada 2 — Atores, personas e jornadas ★

**Objetivo da rodada:** identificar quem interage, em que ordem e com qual intenção.

1. ★ Quais **papéis/atores** participam? (usuário final, admin, sistema externo, job)
2. Para cada papel: é **autenticado**? Qual nível de permissão mínimo?
3. ★ Descreva a **jornada feliz** passo a passo (5–10 passos), do gatilho ao resultado.
4. Existe **jornada alternativa** relevante (ex.: primeiro uso vs. recorrente)?
5. O ator inicia a ação **ativamente** ou o sistema **dispara** (webhook, cron, evento)?
6. Há **múltiplos canais** (web, mobile, API, e-mail)? Qual escopo desta spec?
7. Quem **não** deve ter acesso a esta funcionalidade, mesmo autenticado?
8. Há **impersonação**, suporte interno ou auditoria assistida envolvida?
9. Mensagens e feedback ao usuário: **idioma**, tom e canal (toast, e-mail, in-app)?
10. A feature exige **onboarding**, tutorial ou estado "não configurado" visível?

**Gate:** não avance sem jornada feliz acordada e papéis com permissões mínimas.

---

## Rodada 3 — Comportamento funcional e regras de negócio ★

**Objetivo da rodada:** transformar a jornada em regras testáveis, sem implementação.

1. ★ Para cada passo da jornada: qual **entrada** o sistema recebe e qual **saída**
   observável produz?
2. ★ Quais **validações** bloqueiam o fluxo? (formato, duplicidade, estado prévio)
3. Quais **estados** a entidade principal pode assumir? (diagrama verbal é suficiente)
4. Transições de estado: o que **dispara** cada uma e o que é **irreversível**?
5. Há **regras de negócio numéricas**? (limites, quotas, janelas de tempo, retries)
6. Comportamento em **concorrência**: dois usuários/ações simultâneas — quem prevalece?
7. A feature é **síncrona** ou aceita processamento **assíncrono**? SLA esperado?
8. Há **idempotência** exigida? O que acontece se a mesma ação for repetida?
9. Notificações ou efeitos colaterais: o que dispara **evento** para outros módulos?
10. Existe **feature flag**, rollout gradual ou modo somente-leitura durante implantação?
11. Comportamento com **dados parciais** ou legado sem o novo campo/integração?
12. O que o sistema faz quando o usuário **cancela** ou **desiste** no meio do fluxo?

**Gate:** não avance sem lista de validações, estados e regras numéricas (ou "não há").

---

## Rodada 4 — Dados, integrações e contratos ★

**Objetivo da rodada:** definir persistência, APIs externas e formato de troca.

1. ★ Quais **dados** devem ser persistidos? Quais são **efêmeros**?
2. ★ Onde cada dado vive? (tabela/coleção existente, novo armazenamento, cache)
3. Dados **sensíveis** ou sujeitos a LGPD? Retenção e direito de exclusão?
4. ★ Há **integração externa**? Nome do serviço, ambiente (sandbox/prod) e dono das credenciais.
5. Tipo de autenticação externa: API key, OAuth (quem consente?), mTLS, webhook secret?
6. **Escopos/permissões** mínimos necessários na integração?
7. Limites da API externa: rate limit, paginação, tamanho de payload, timeout?
8. Contrato de **entrada/saída** interno: REST, GraphQL, evento, fila? Versionamento?
9. Campos **obrigatórios vs. opcionais** no payload principal? Exemplo real desejado?
10. Como tratar **dessincronia** com o sistema externo (stale data, retry, reconciliação)?
11. Há **migração de dados** existentes? Critério de corte e rollback?
12. Logs e auditoria: quais campos podem ser logados sem expor dado sensível?

**Gate:** não avance sem mapa de persistência e integrações (ou confirmação explícita
de "nenhuma integração externa").

---

## Rodada 5 — RNF, segurança e cenários de exceção ★

**Objetivo da rodada:** tornar mensurável o que não é funcional e cobrir falhas.

1. ★ **Performance:** tempo máximo aceitável (p95/p99) para a operação principal?
2. ★ **Disponibilidade:** a feature pode degradar graciosamente se X falhar?
3. Volume esperado: usuários simultâneos, requisições/min, registros/dia?
4. **Segurança:** vetores OWASP relevantes (injeção, IDOR, CSRF, SSRF)?
5. Autorização: como garantir que usuário A **não acessa** recurso de B?
6. O que acontece se **token/sessão expira** no meio do fluxo?
7. Falha da integração externa: retry, fila, mensagem ao usuário, fallback?
8. Falha de persistência: comportamento transacional (tudo-ou-nada vs. compensação)?
9. **Timeout** máximo antes de exibir erro? Texto/código de erro visível ao usuário?
10. Monitoramento: métricas/alertas mínimos para considerar a feature saudável?
11. Cenários de **abuso** (spam, brute force, scraping): há mitigação nesta spec?
12. Requisitos de **acessibilidade** ou conformidade além do padrão do produto?

**Gate:** não avance sem pelo menos um alvo numérico de performance ou confirmação
explícita de "herda RNF do PRD" com referência à seção.

---

## Rodada 6 — Dependências, ADRs e critérios de aceitação ★

**Objetivo da rodada:** amarrar rastreabilidade e definir "pronto".

1. ★ Esta spec **depende** de outra spec, módulo ou infra já existente? Quais?
2. Há **bloqueio externo** (time terceiro, aprovação legal, credencial de produção)?
3. Decisões que **precisam virar ADR** nesta spec? (liste candidatas, não decida sozinho)
4. Alternativas já descartadas pelo time e **por quê**?
5. ★ Liste 5–10 **critérios de aceitação** verificáveis (comportamento, não implementação).
6. Como validar em **ambiente de homologação** sem dados de produção?
7. Há **seed/fixture** mínimo necessário para testar manualmente?
8. O que constitui **regressão** inaceitável em módulos adjacentes?
9. Skills de `.agents/skills/` que **devem** reger a implementação?
10. Após implementação, quem **aprova** o fechamento (papel, não nome se desconhecido)?
11. Documentação usuário/API precisa ser atualizada nesta entrega?
12. Há **débito técnico** aceito explicitamente para cumprir escopo? Qual?

**Gate:** não avance sem critérios de aceitação enumerados e dependências nomeadas.

---

## Rodada 7 — Confirmação final ★

**Não gere arquivos antes desta rodada.** Vale sempre, inclusive com PRD/código.

Com contexto existente, separe o resumo em:

- **Do contexto (certeza alta):** PRD/código/specs — com citação.
- **Desta feature (perguntas/respostas):** o que é novo ou foi esclarecido.

Conteúdo do resumo (não a spec completa):

1. Objetivo e escopo (dentro/fora) em bullet points
2. Atores e jornada feliz (resumo)
3. Regras de negócio e estados principais
4. Dados e integrações
5. RNF e tratamento de erros críticos
6. Dependências e critérios de aceitação
7. ADRs candidatas
8. Itens ★ ainda **incertos** (deve ser vazio)

Perguntas obrigatórias de fechamento:

1. ★ "O resumo está **correto**? Algo tirado do PRD/código está **errado**?"
2. ★ "Posso **gerar a spec** com base neste resumo?"
3. ★ "Há algo que **não** deve aparecer na spec ou na implementação?"
4. (Opcional) Spec **mais detalhada** ou **mais enxuta**?

Somente com confirmação explícita, prossiga para a Fase 4.

---

## Perguntas por tipo de feature (adicione à rodada pertinente)

Use quando a descrição inicial indicar o tipo. **Não substituem** as rodadas acima.

### Integração OAuth / terceiros
- Quem é o **resource owner** (usuário final vs. conta da empresa)?
- Fluxo: authorization code, PKCE, device, client credentials?
- O que acontece se o usuário **revoga** acesso no provedor?
- Refresh token: onde armazenar, rotação, expiração?

### CRUD / entidade de domínio
- Quem pode **criar/editar/excluir**? Soft delete ou hard delete?
- Campos **imutáveis** após criação? Histórico de alterações?
- Busca, filtros, ordenação e paginação exigidos nesta entrega?

### Relatórios / exportação
- Formato (CSV, PDF, XLSX), limite de linhas, agendamento?
- Dados em tempo real ou snapshot? Fuso horário?

### Notificações / mensageria
- Canal (e-mail, push, SMS, in-app), template, opt-out?
- Garantia de entrega (at-least-once) e duplicatas?

### Jobs / processamento em background
- Frequência, janela de execução, overlap permitido?
- Dead letter, alerta operacional, reprocessamento manual?

---

## Anti-padrões (não faça)

| Anti-padrão | Faça em vez disso |
|-------------|-------------------|
| "Assumi OAuth porque mencionou Google" | Pergunte fluxo, escopos e dono das credenciais |
| "Coloquei RNF genérico rápido/responsivo" | Peça alvo numérico ou referência ao PRD |
| "Escopo fora vazio — dá para preencher depois" | Exija lista fora do escopo na Rodada 1 |
| Sem contexto: rodada com 4 perguntas | Cumpra mínimo de 8 por rodada |
| Com contexto: perguntas redundantes ao PRD | Pergunte só incertezas da **feature** |
| "Criei a spec com marcadores para resolver depois" | Resolva incertezas ★ na Fase 3 |
| "PRD já define escopo global" | Escopo **desta feature** ainda pode exigir pergunta |
| "Assumi sem evidência unívoca" | Incerto → pergunta; certo → citação no resumo |

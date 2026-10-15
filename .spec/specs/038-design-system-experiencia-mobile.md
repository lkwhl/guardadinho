# Spec 038 — Refatoração para o Design System v1.0 e a nova experiência mobile

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código — nunca o **como** detalhado (stack, classes, algoritmos). Deriva do PRD
> (`.spec/prd.md`) e o referencia.

| Campo | Valor |
|-------|-------|
| ID | 038 |
| Slug | `design-system-experiencia-mobile` |
| Status | Concluída |
| Criada em | 2026-10-15 |
| Atualizada em | 2026-10-15 |
| Responsável | Usuário (dono do produto) |

## Objetivo

Refazer a camada de apresentação do Guardadinho seguindo o **Design System v1.0**
(`design-system/Guardadinho Design System.dc.html` + `design-system/tokens/globals.css`)
e a referência mobile `design-system/GuardadinhoApp.dc.html`, para que o uso no celular
responda de relance à pergunta central do produto — **quanto vai sobrar** — e permita
confirmar pagamentos, lançar despesas e gerar projeções com o polegar, sem rolar de lado
nem passar por diálogos de formulário. Cumpre a visão do PRD de "PWA de gestão financeira
pessoal" cujo diferencial é projetar os próximos meses (`.spec/prd.md`, Objetivo).

## Contexto

- O app já é um PWA (Serwist, manifest, barra inferior mobile — spec 035) com a paleta
  verde-floresta da spec 011 (ADR-048/ADR-049 do PRD), mas a experiência ainda é a de
  desktop encolhida: dashboard em cards/tabelas (spec 033), listas CRUD em tabelas,
  formulários em diálogos centrados, toast no topo sem desfazer e só modo claro
  (ADR-048: "dark mode continua fora de escopo").
- O usuário entregou em `design-system/` (sincronizado em 2026-10-15, ver
  `design-system/github.md`):
  - **Design System v1.0** — princípios ("O futuro vem primeiro", "Ao alcance do
    polegar", "Uma ação, um lugar", "O teclado não esconde nada"), escalas e papéis
    semânticos claro/escuro, tipografia, espaço/forma, movimento, inventário de
    componentes com estados, padrões mobile e regras de gráfico. É **só mobile** — não
    há orientação para desktop.
  - **`tokens/globals.css`** — pronto para substituir `src/app/globals.css` (Tailwind v4),
    evoluindo os valores-âncora da spec 011 (#14301F, #3E8B5C, #C9973F, #B5502E, #F6F7F3).
  - **Protótipo Android** (`GuardadinhoApp.dc.html`) com navegação, 3 variações do
    Início (A, B, C), telas Transações, Dívidas, Recorrentes, Fontes, Casa e
    Investimentos, sheets de confirmar/quitar/detalhe/ações/gerar/despesa e snackbar com
    Desfazer. Ações de telas não prototipadas aparecem como "fora deste protótipo".
- A camada de dados já cobre quase tudo que o protótipo exige: confirmar pagamento
  (`PATCH /api/transacoes/[id]`), pagamento com quitação antecipada na mesma chamada
  (`POST /api/dividas/[id]/quitacao-antecipada` com `transacao_id`), despesa avulsa
  (`/api/transacoes/avulsas`), projeção com cenário de salário efêmero
  (`POST /api/projecao` com `cenario`), toggle ativo/essencial em regras, dívidas e
  fontes, resumo do dashboard (`GET /api/dashboard/resumo`), Casa e Investimentos.
- Onde o protótipo diverge das regras de negócio vigentes, **prevalece a regra vigente**
  (esta spec é só de apresentação):
  - Detalhe de fonte de renda no protótipo mostra Simples/INSS calculados — o PRD
    removeu a configuração tributária (ADR-121/ADR-122, spec 034: impostos são contas
    recorrentes). O detalhe mostra o valor informado da fonte, sem decomposição.
  - Card "Pode gastar por dia" mostra "R$ X já usados" — a verba é informativa, sem
    acompanhar gasto real (ADR-135). Mostra-se só o valor por dia e o ciclo.

## Escopo

**Dentro do escopo**
- Fundação visual: tokens do DS (claro e escuro) substituindo os da spec 011; escala
  tipográfica, raios, elevação, movimento e utilitários (`alvo-toque`, `valor`) do DS.
- Tema: segue o sistema por padrão, com seletor Sistema/Claro/Escuro no sheet "Mais",
  guardado no dispositivo.
- Componentes base reescritos com as variantes e estados do DS: botões (primário, tonal,
  contorno, texto, destrutivo; grande/médio/compacto; ícone; FAB estendido; carregando),
  campos (padrão, foco, erro, bloqueado), campo de valor com teclado numérico próprio,
  segmentado, chips de filtro com contagem, switch, check de pagamento (5 estados),
  badges de status, barras de progresso (parcelas e mês pago/a pagar/sobra), linhas de
  lista (lançamento, dívida, recorrente, fonte), app bar de tela, seletor de mês, barra
  inferior, bottom sheet, sheet em tela cheia, snackbar com Desfazer, esqueleto, estado
  vazio, estado de erro e banner offline.
- Navegação: barra inferior Início · Transações · Dívidas · Recorrentes · Mais; sheet
  "Mais" com conta, demais telas, tema e sair; FAB contextual por tela.
- Telas da referência, como no protótipo: **Início (variação B — agenda do mês)**,
  Transações, Dívidas, Recorrentes, Fontes de renda, Casa (Lançamentos/Contas/Categorias)
  e Investimentos.
- Sheets da referência: confirmar pagamento/recebimento (com quitação antecipada
  opcional), quitar antecipadamente, detalhe (lançamento, dívida, recorrente, fonte),
  ações (Transações, Investimentos, Nova conta da casa), gerar projeção (com simulação de
  salário) e nova despesa/despesa da casa/aporte.
- Desfazer em toda ação reversível do protótipo: confirmar, quitar, salvar despesa/aporte,
  gerar projeção e excluir.
- Telas e fluxos que existem hoje e não estão prototipados, **adaptados aos padrões do
  DS**: Categorias, Arquivo, Conta (perfil, troca de senha), Gerenciar projeções, Editar
  receita em massa, e os formulários de criar/editar dívida, conta recorrente, fonte de
  renda, categoria, despesa avulsa, configuração de investimentos e resgate.
- Nova tela **Análise** (acessível pelo "Mais"), reunindo e ampliando o que sai do
  dashboard atual: despesas por categoria, histórico de meses, sobra mês a mês, ranking de
  contas, mês mais apertado, sobra acumulada em 12 meses, alívio de dívidas e variação de
  gastos.
- Estados de carregamento (esqueleto), erro ("Tentar de novo") e offline (banner) em
  todas as telas acima.
- Desktop (≥980px): mantém a sidebar (com os novos tokens e nomes de itens) e exibe as
  mesmas telas novas numa coluna central; sheets abrem como diálogos centrados.

**Fora do escopo**
- Redesenho específico de desktop (layouts multi-coluna, tabelas largas, atalhos de
  teclado) — o DS não tem orientação de desktop.
- Reestruturação de Compras, Simulador (lista, cenário, comparação) e Auditoria — ficam
  com o layout atual, recebendo só os novos tokens, componentes base e tema escuro.
- Reestruturação das telas de autenticação (login, cadastro, recuperar/redefinir senha) —
  só tokens e tema.
- Qualquer tabela, coluna, migration, RPC, Route Handler novo ou mudança de regra de
  negócio (projeção, materialização, quitação, reserva, verba, impostos).
- "Editar valor previsto" de lançamento gerado de conta recorrente ou dívida (não há
  operação no servidor; o protótipo marca como "fora"). Receitas seguem editáveis via
  "Editar receita em massa"; avulsas via edição de avulsa.
- Decomposição tributária no detalhe de fonte e acompanhamento de gasto real da verba
  (ver Contexto).
- Variações A e C do Início; seletor de variação.
- Busca na app bar, swipe em linhas, pull-to-refresh.
- Preferência de tema sincronizada entre dispositivos.
- Mudanças na parte PWA da spec 035 (Serwist, manifest, ícones, cache) — specs
  independentes.

## Histórias de usuário

- **HU01** — Como usuário, quero ver ao abrir o app quanto vai sobrar no mês e o que falta
  pagar, dia a dia, para saber de relance se estou no caminho.
- **HU02** — Como usuário, quero confirmar um pagamento ou recebimento com um toque no
  círculo da conta e ajustar o valor num teclado numérico, para registrar o real sem
  abrir formulário.
- **HU03** — Como usuário, quero desfazer imediatamente qualquer ação que acabei de fazer,
  para não ter medo de tocar errado.
- **HU04** — Como usuário, quero navegar entre meses passados e futuros e gerar a projeção
  de meses ainda vazios no mesmo lugar, para planejar sem trocar de tela.
- **HU05** — Como usuário, quero lançar uma despesa avulsa ou um aporte com poucos toques
  (valor, categoria, data), para registrar na hora em que acontece.
- **HU06** — Como usuário, quero ver os detalhes de qualquer item (lançamento, dívida,
  conta, fonte) num painel de baixo e encontrar ali editar, pausar, quitar ou excluir,
  para que cada ação fique em um lugar só.
- **HU07** — Como usuário, quero acompanhar dívidas, contas recorrentes, fontes, Casa e
  Investimentos em listas legíveis no celular, sem tabelas com rolagem lateral.
- **HU08** — Como usuário, quero usar o app no tema escuro ou claro (ou seguir o sistema),
  para ler com conforto em qualquer ambiente.
- **HU09** — Como usuário, quero uma tela de análise com previsões (mês mais apertado,
  sobra acumulada, quando as dívidas aliviam, gastos que crescem), para ter controle e
  antecipar o futuro.
- **HU10** — Como usuário, quero que as telas não prototipadas (categorias, arquivo,
  conta, projeções, formulários) sigam o mesmo padrão, para a experiência ser coesa.
- **HU11** — Como usuário no computador, quero continuar usando o app com a sidebar e o
  mesmo conteúdo novo, para não perder o acesso no desktop.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Usuário autenticado (dono do produto, Pâmela ou qualquer conta do cadastro público) | Usa todas as telas; dados isolados por RLS (`user_id`), sem mudança de permissão. |
| Visitante não autenticado | Só vê telas de autenticação (apenas restilizadas). |

## Requisitos Funcionais (EARS)

### Fundação visual e tema

- **RF01** (HU07, HU08) — O sistema DEVE usar exclusivamente os papéis semânticos de cor,
  a escala tipográfica, os raios, as elevações e as durações/curvas de movimento do DS em
  todas as telas autenticadas e de autenticação. _(ubíquo)_
- **RF02** (HU08) — ENQUANTO nenhuma preferência de tema estiver salva no dispositivo, o
  sistema DEVE seguir o tema claro/escuro do sistema operacional. _(estado)_
- **RF03** (HU08) — QUANDO o usuário escolher Sistema, Claro ou Escuro no seletor de tema
  do sheet "Mais", o sistema DEVE aplicar o tema imediatamente e mantê-lo nas próximas
  aberturas naquele dispositivo. _(evento)_
- **RF04** (HU08) — O sistema DEVE abrir já no tema efetivo, sem exibir o tema oposto
  durante o carregamento da página. _(ubíquo)_
- **RF05** (HU08) — O sistema DEVE ajustar a cor da barra de status/navegador ao tema e à
  superfície do topo da tela atual. _(ubíquo)_
- **RF06** (HU07) — ONDE o sistema operacional estiver com "reduzir movimento" ativo, o
  sistema DEVE substituir animações de sheet, barras e transições por troca instantânea.
  _(opcional)_

### Navegação

- **RF07** (HU07) — Abaixo de 980px, o sistema DEVE exibir uma barra inferior fixa com, nesta
  ordem, Início, Transações, Dívidas, Recorrentes e Mais, com indicador em pílula no item
  ativo e rótulos inteiros. _(ubíquo)_
- **RF08** (HU07, HU10) — QUANDO o usuário tocar em "Mais", o sistema DEVE abrir um sheet com
  o cabeçalho da conta (nome, e-mail, botão "Conta"), os itens Casa, Investimentos,
  Fontes de renda, Análise, Categorias, Arquivo e as features ligadas por flag (Compras,
  Simulador, Auditoria), o seletor de tema e "Sair". _(evento)_
- **RF09** (HU07) — ENQUANTO a tela atual for alcançável pelo "Mais", o sistema DEVE marcar o
  item "Mais" como ativo na barra inferior. _(estado)_
- **RF10** (HU05) — O sistema DEVE exibir um FAB estendido acima da barra inferior nas telas
  e com as ações: Transações → "Despesa"; Dívidas → "Nova dívida"; Recorrentes → "Nova
  conta"; Fontes → "Nova fonte"; Casa → "Nova conta" (abre ações da casa);
  Investimentos → "Aporte". O Início não tem FAB. _(ubíquo)_
- **RF11** (HU07) — ENQUANTO um snackbar estiver visível, o sistema DEVE deslocar o FAB para
  cima, sem sobreposição. _(estado)_
- **RF12** (HU11) — A partir de 980px, o sistema DEVE manter a sidebar com os mesmos destinos
  da barra inferior e do "Mais" (inclusive Análise e seletor de tema), e exibir o conteúdo
  das telas novas numa coluna central de largura máxima, sem barra inferior. _(ubíquo)_

### Início (agenda do mês)

- **RF13** (HU01) — QUANDO o usuário abrir o Início, o sistema DEVE exibir a saudação por
  horário (Bom dia < 12h, Boa tarde < 18h, Boa noite) com o primeiro nome, a data de hoje
  (America/Sao_Paulo) e o mês atual selecionado. _(evento)_
- **RF14** (HU04) — O sistema DEVE exibir uma faixa horizontal de meses (passados e futuros
  da janela do resumo) com a sobra de cada mês em formato compacto; QUANDO o usuário tocar
  um mês, o sistema DEVE torná-lo o mês selecionado. _(evento)_
- **RF15** (HU01) — O sistema DEVE exibir para o mês selecionado um destaque com rótulo
  "Vai sobrar" (atual/futuro com projeção), "Sobrou" (passado) ou "Sem projeção", o
  badge de período (Mês atual, Fechado, Previsto, Sem projeção) e os valores Receita,
  Despesas e — no mês atual — A pagar, ou — nos demais — Dívidas. _(ubíquo)_
- **RF16** (HU01, HU02) — ENQUANTO o mês selecionado for o atual, o sistema DEVE listar os
  lançamentos agrupados em "Atrasadas", um grupo por dia de vencimento a partir de hoje
  ("Hoje · qui, 15", "Amanhã · sex, 16", "Sáb, 17"…) e "Pagas e recebidas · N"
  (recolhível, fechado por padrão), cada grupo com seu total. _(estado)_
- **RF17** (HU04) — ENQUANTO o mês selecionado for passado ou futuro com projeção, o sistema
  DEVE listar os lançamentos num único grupo ("Pagas e recebidas" ou "Previstas").
  _(estado)_
- **RF18** (HU04) — SE o mês selecionado for futuro e não tiver projeção, ENTÃO o sistema
  DEVE exibir o estado vazio "Este mês ainda não tem projeção" com o botão "Gerar
  projeção", que abre o sheet de gerar já iniciando naquele mês. _(indesejado)_

### Linhas de lançamento e confirmação

- **RF19** (HU02) — O sistema DEVE exibir cada lançamento como linha com check à esquerda
  (estados: a pagar, vence hoje, atrasada, a receber, pago), nome e meta (texto de
  vencimento — "Pago em dd/mm", "Atrasada N dias", "Vence hoje", "Vence amanhã",
  "Vence sex, 17" até 6 dias, "Vence dd/mm" — seguido de "parcela X/Y", "estimado" ou
  categoria) e valor à direita, com "+ " em receitas. _(ubíquo)_
- **RF20** (HU02) — QUANDO o usuário tocar o check de um lançamento não pago, o sistema DEVE
  abrir o sheet de confirmação com o valor previsto preenchido; QUANDO tocar o check de um
  lançamento pago ou o corpo de qualquer linha, DEVE abrir o detalhe. _(evento)_
- **RF21** (HU02) — O sheet de confirmação DEVE mostrar título "Confirmar pagamento" ou
  "Confirmar recebimento", resumo do item com badge de status, valor em destaque editável
  por teclado numérico próprio (1–9, 00, 0, apagar; entrada em centavos; até 9 dígitos)
  e a dica do previsto ("Previsto R$ X · média de 3 meses" quando estimado; quando o valor
  diverge, "R$ X acima/abaixo do previsto · usar R$ Y", que restaura o previsto ao toque).
  _(ubíquo)_
- **RF22** (HU02) — ONDE o lançamento for parcela de dívida, o sheet de confirmação DEVE
  oferecer o switch "Inclui quitação antecipada"; QUANDO ligado, DEVE exibir o segmentado
  "Menos parcelas" / "Parcela menor" e a prévia do novo plano ("Depois deste pagamento:
  Nx de R$ Y" ou "Esse valor quita a dívida inteira"). _(opcional)_
- **RF23** (HU02) — SE o valor digitado for zero, ENTÃO o sistema DEVE desabilitar o botão
  principal, exibindo "Digite um valor"; caso contrário, o botão DEVE mostrar
  "Confirmar R$ X". _(indesejado)_

### Desfazer e feedback

- **RF24** (HU03) — QUANDO o usuário concluir confirmar, quitar, salvar despesa/aporte,
  gerar projeção ou excluir, o sistema DEVE refletir o resultado na tela imediatamente e
  exibir um snackbar inferior com a mensagem da ação e o botão "Desfazer" por 5 segundos.
  _(evento)_
- **RF25** (HU03) — QUANDO o usuário tocar "Desfazer" dentro desse prazo, o sistema DEVE
  restaurar a tela ao estado anterior sem que a ação chegue a ser gravada. _(evento)_
- **RF26** (HU03) — QUANDO o prazo do snackbar terminar, o usuário iniciar outra ação
  desfazível, trocar de tela, ou o app for para segundo plano/fechado, o sistema DEVE
  gravar a ação pendente no servidor. _(evento)_
- **RF27** (HU03) — SE a gravação de uma ação pendente falhar, ENTÃO o sistema DEVE reverter
  a tela ao estado do servidor e exibir um snackbar de erro no tom do DS (ex.: "Não deu
  para salvar. Tente de novo."), sem expor detalhes internos. _(indesejado)_
- **RF28** (HU03) — QUANDO a gravação de "Gerar projeção" terminar, o sistema DEVE exibir o
  resultado ("N lançamentos gerados · mmm/aa a mmm/aa" ou "Esses meses já estavam
  projetados") e os avisos de contas variáveis puladas (ADR-019/ADR-124 do PRD). _(evento)_
- **RF29** (HU06) — QUANDO o usuário pedir para excluir um item, o sistema DEVE pedir
  confirmação dentro do próprio sheet ("Excluir "X" de outubro? Dá para desfazer logo em
  seguida." com Cancelar/Excluir), nunca em alerta do navegador. _(evento)_
- **RF30** (HU03) — O sistema DEVE exibir toda mensagem de sucesso, erro ou aviso no
  snackbar inferior do DS, substituindo o toast no topo. _(ubíquo)_

### Transações

- **RF31** (HU04, HU07) — A tela Transações DEVE exibir app bar com título e menu de ações,
  seletor de mês fixo (chevrons, nome do mês e período: mês atual/fechado/previsto/sem
  projeção), resumo Receitas · Despesas · Sobra e chips Todas · A pagar (n) · Pagas (n)
  · Receitas (n). _(ubíquo)_
- **RF32** (HU07) — O sistema DEVE agrupar as linhas filtradas em "Atrasadas", "A pagar",
  "A receber" e "Pagas e recebidas" (ou "Recebidas" no filtro Receitas), cada um com total;
  SE o filtro não tiver resultado, ENTÃO DEVE exibir "Nada por aqui com esse filtro.";
  SE o mês não tiver projeção, ENTÃO DEVE exibir o estado vazio com "Gerar projeção".
  _(ubíquo)_
- **RF33** (HU04) — QUANDO o usuário abrir o menu de ações de Transações, o sistema DEVE
  oferecer "Gerar projeção", "Editar receita em massa" e "Gerenciar projeções". _(evento)_

### Gerar projeção

- **RF34** (HU04) — O sheet "Gerar projeção" DEVE oferecer "Quantos meses" (1, 3, 6, 12;
  padrão 3), "A partir de" numa faixa de meses com marca nos já projetados (início padrão:
  mês seguinte ao último projetado, ou o mês escolhido quando aberto de um mês vazio),
  resumo do intervalo e dos meses que serão ignorados, e o botão "Gerar N meses".
  _(ubíquo)_
- **RF35** (HU04) — ONDE o switch "Simular salário desejado" estiver ligado, o sistema DEVE
  pedir o tipo (PJ, MEI, CLT, Outros) e o valor (total da nota para PJ, líquido nos demais)
  e enviá-los como cenário efêmero da geração (ADR-017 do PRD). _(opcional)_

### Despesa avulsa e aporte

- **RF36** (HU05) — O sheet de despesa DEVE abrir em tela cheia nos modos "Nova despesa",
  "Despesa da casa" e "Registrar aporte", com fechar e "Salvar" no topo, valor com
  teclado próprio, "Descrição (opcional)", categoria em chips, data em segmentado
  "Hoje, dd/mm" / "Ontem" / "Outra data" (calendário), switch "Já paga" (ausente no
  aporte) e botão "Salvar R$ X" preso acima do teclado. _(ubíquo)_
- **RF37** (HU05) — O sistema DEVE mostrar nos chips as categorias de despesa elegíveis ao
  modo (geral: todas de despesa; casa: subtipo Casa; aporte: subtipo Investimento), as
  mais usadas primeiro, e um chip "Outra" que abre a lista completa. _(ubíquo)_
- **RF38** (HU05) — SE o valor for zero ou nenhuma categoria estiver escolhida, ENTÃO o
  sistema DEVE manter "Salvar" desabilitado. _(indesejado)_
- **RF39** (HU05) — ENQUANTO o teclado do sistema estiver aberto num campo de texto, o
  sistema DEVE manter o botão de ação visível acima dele. _(estado)_

### Detalhe (sheet)

- **RF40** (HU06) — QUANDO o usuário abrir o detalhe de um **lançamento**, o sistema DEVE
  mostrar valor em destaque, status, vencimento/data, categoria, origem (Despesa avulsa,
  Dívida · parcela X de Y, Fonte de renda, Conta recorrente · fixa/variável) e estimativa
  quando houver; primário "Confirmar pagamento/recebimento" quando não pago; ações
  "Editar" (só avulsas) e "Excluir lançamento" (avulsas e gerados não pagos). _(evento)_
- **RF41** (HU06) — QUANDO o usuário abrir o detalhe de uma **dívida**, o sistema DEVE mostrar
  parcela por mês, badge Essencial, progresso "N de M parcelas pagas", restante,
  quitação prevista, valor total, vencimento e categoria; primário "Quitar
  antecipadamente"; ações "Editar dívida" e "Pausar e mover para o Arquivo". _(evento)_
- **RF42** (HU06) — QUANDO o usuário abrir o detalhe de uma **conta recorrente**, o sistema
  DEVE mostrar valor (fixo) ou "≈" média/estimativa (variável), vencimento, frequência,
  categoria, tipo, o switch "Essencial na reserva" e as ações "Editar conta" e "Pausar e
  mover para o Arquivo". _(evento)_
- **RF43** (HU06) — QUANDO o usuário abrir o detalhe de uma **fonte de renda**, o sistema
  DEVE mostrar valor, badge do tipo, recebimento, categoria e tipo de valor, e as ações
  "Editar fonte" e "Pausar e mover para o Arquivo". _(evento)_
- **RF44** (HU06) — O sheet "Quitar antecipadamente" DEVE mostrar parcelas pagas e parcela
  atual, "Valor extra para abater" com teclado próprio, dica "Saldo devedor R$ X" que
  preenche o saldo ao toque, segmentado de estratégia, prévia do novo plano e o botão
  "Abater R$ X". _(ubíquo)_
- **RF45** (HU06) — QUANDO o usuário pausar um item, o sistema DEVE tratá-lo como ação
  desfazível (RF24–RF26) e removê-lo da lista ativa. _(evento)_

### Dívidas, Recorrentes, Fontes, Casa e Investimentos

- **RF46** (HU07) — A tela Dívidas DEVE exibir resumo ("Restam R$ X em N dívidas · R$ Y por
  mês", Quitadas, Já pago em parcelas) e uma linha por dívida ativa com nome, badge
  Essencial, "Quita em mmm/aaaa · restam R$", parcela por mês e progresso X/Y. _(ubíquo)_
- **RF47** (HU07) — A tela Recorrentes DEVE exibir "Por mês, em média" com total e contagem,
  segmentado Todas · Fixas · Variáveis e linhas com tile "DIA nn", nome, badge Essencial,
  "{categoria} · fixo" ou "· média/estimado" e valor ("≈" nas variáveis). _(ubíquo)_
- **RF48** (HU07) — A tela Fontes de renda DEVE exibir o total mensal das fontes ativas e
  linhas com sigla do tipo, nome, "Todo dia N" e valor. _(ubíquo)_
- **RF49** (HU07) — A tela Casa DEVE exibir destaque "Casa em {mês}" com total e barra
  pago/a pagar, segmentado Lançamentos · Contas · Categorias (esta com barras horizontais
  dos próximos 12 meses por categoria da Casa, até 6 + "Outras") e o aviso de dívidas da
  casa. _(ubíquo)_
- **RF50** (HU05) — QUANDO o usuário tocar "Nova conta" em Casa, o sistema DEVE oferecer
  "Conta recorrente" (formulário de recorrente com subtipo Casa) e "Despesa avulsa"
  (sheet de despesa no modo casa). _(evento)_
- **RF51** (HU07) — A tela Investimentos DEVE exibir destaque "Guardado" (inicial, aportes,
  resgates), "Pode gastar por dia" do ciclo atual (valor por dia, dias restantes, verba e
  período), reserva mínima e meta com progresso, "Para guardar" por ciclo e
  movimentações; o menu de ações DEVE oferecer "Configurar" e "Registrar resgate".
  _(ubíquo)_

### Telas não prototipadas

- **RF52** (HU10) — Os formulários de criar/editar dívida, conta recorrente, fonte de renda,
  categoria, despesa avulsa, configuração de investimentos e resgate DEVEM abrir em sheet
  de tela cheia, com "Salvar" no topo e botão de ação acima do teclado, campos ≥16px e
  erros por campo no padrão do DS, preservando todos os campos e validações atuais.
  _(ubíquo)_
- **RF53** (HU10) — As telas Categorias, Arquivo, Conta, Gerenciar projeções e Editar receita
  em massa DEVEM usar app bar, linhas de lista, badges, chips/segmentado e sheets do DS,
  sem tabela com rolagem lateral, preservando todas as funcionalidades atuais. _(ubíquo)_
- **RF54** (HU08) — ONDE Compras, Simulador ou Auditoria estiverem ligadas por flag, o sistema
  DEVE exibi-las com os novos tokens, componentes base e tema, mantendo a estrutura
  atual. _(opcional)_

### Análise

- **RF55** (HU09) — A tela Análise DEVE exibir "Sobra mês a mês" em barras com leitura fixa
  acima do gráfico, 6 meses por vez com navegação, seleção por toque na coluna inteira e a
  codificação do DS (realizado sólido, mês atual com contorno dourado, previsto hachurado,
  sem projeção tracejado com "Gerar projeção", nunca como zero). _(ubíquo)_
- **RF56** (HU09) — A tela Análise DEVE exibir despesas por categoria em barras horizontais
  (máx. 6 + "Outras", paleta categórica de ordem fixa) com período Mês atual · Próximos 12
  · Últimos 12. _(ubíquo)_
- **RF57** (HU09) — A tela Análise DEVE exibir o histórico de meses como lista (mês, receita,
  despesas, sobra) e o ranking de contas individuais por valor. _(ubíquo)_
- **RF58** (HU09) — A tela Análise DEVE destacar o **mês mais apertado** (menor sobra prevista
  nos próximos 12 meses) e alertar cada mês com sobra prevista negativa. _(ubíquo)_
- **RF59** (HU09) — A tela Análise DEVE exibir a **sobra acumulada** prevista nos próximos 12
  meses e, SE houver meses sem projeção, ENTÃO informar quantos e oferecer "Gerar
  projeção". _(ubíquo)_
- **RF60** (HU09) — A tela Análise DEVE exibir o **alívio de dívidas**: para cada dívida
  ativa, o mês de término e o aumento da sobra mensal a partir do mês seguinte (ex.: "Em
  mai/27 sobram +R$ 680/mês com o fim do Carro"), em ordem cronológica. _(ubíquo)_
- **RF61** (HU09) — A tela Análise DEVE exibir a **variação de gastos**: despesa prevista do
  mês atual contra a média dos últimos 3 a 6 meses realizados, no total e por categoria,
  destacando as categorias que mais crescem (RF06 do PRD). _(ubíquo)_
- **RF62** (HU09) — O sistema DEVE garantir que nenhum gráfico seja a única forma de ler o
  dado: todo valor do gráfico DEVE estar disponível em texto. _(ubíquo)_

### Estados

- **RF63** (HU07) — ENQUANTO os dados de uma tela carregam, o sistema DEVE exibir esqueleto
  no formato final do conteúdo, em vez de "Carregando…". _(estado)_
- **RF64** (HU07) — SE o carregamento de uma tela falhar, ENTÃO o sistema DEVE exibir
  "Não deu para carregar {conteúdo}." com "Tentar de novo". _(indesejado)_
- **RF65** (HU07) — ENQUANTO o dispositivo estiver sem conexão, o sistema DEVE exibir o banner
  "Sem conexão." com o horário dos dados mostrados, quando houver. _(estado)_

## Requisitos Não-Funcionais

- **RNF01** — Herda RNF01–RNF05 do PRD (free tier, zod único validador, timezone
  America/Sao_Paulo, hook de pré-commit lint + type-check, sem segredos commitados).
- **RNF02** — Todo alvo interativo DEVE ter área de toque ≥ 48×48px (DS, princípio 2).
- **RNF03** — Texto ≤ 14px DEVE ter contraste ≥ 4,5:1 sobre sua superfície nos dois temas;
  indicadores não-textuais ≥ 3:1 (valores anotados nos tokens do DS).
- **RNF04** — Campos de texto DEVEM ter fonte ≥ 16px; legendas ≥ 12px.
- **RNF05** — Valores monetários DEVEM usar algarismos tabulares, alinhamento à direita e
  sempre centavos (exceto formatos compactos "mil" explicitamente desenhados no DS).
- **RNF06** — Nenhuma tela DEVE ter rolagem horizontal da página em larguras ≥ 360px.
- **RNF07** — Cor nunca DEVE ser o único sinal de status (badge/ícone/texto acompanham).
- **RNF08** — Sheets DEVEM entrar em 320ms e sair em 240ms; switches/checks em 120ms;
  trocas de cor/aba em 200ms, com as curvas do DS.
- **RNF09** — O snackbar de Desfazer DEVE permanecer 5 segundos; ações pendentes DEVEM ser
  gravadas em até 1 segundo após o fim do prazo ou a saída da tela.
- **RNF10** — Nenhuma mudança de RLS, schema ou Route Handler; toda mutation continua pelos
  Route Handlers existentes com validação zod.

## Design técnico

**Camadas afetadas:** apenas apresentação (`src/app/**/page.tsx`, `src/app/layout.tsx`,
`src/app/(dashboard)/layout.tsx`, `src/app/globals.css`, `src/components/**`) e hooks
de client (`src/hooks/*`). `src/lib/queries`, `src/lib/actions`, `src/lib/schemas` e
`src/app/api` não mudam, exceto cálculos puros em memória para a Análise (sem nova
leitura no banco).

**Fundação**
- `design-system/tokens/globals.css` substitui `src/app/globals.css`; os nomes de token
  da spec 011 (`--ink`, `--primary`, `--warn`…) são migrados para os papéis do DS
  (`--text-1`, `--action`, `--negative`…) em todos os componentes.
- Tema por atributo `data-theme` em `<html>`; sem atributo segue o sistema. Preferência no
  `localStorage` do dispositivo, aplicada por script inline no `<head>` antes da
  pintura (RF04). `themeColor` do viewport por esquema de cor; `interactive-widget=
  resizes-content` no viewport (padrão mobile do DS).
- Componentes base em `src/components/ui/` reescritos com variantes do DS, mantendo a API
  atual onde possível; novos: segmentado, chip de filtro, check de pagamento, badge,
  barra de progresso, linhas de lista, app bar, seletor de mês, FAB, sheet (inferior e
  tela cheia — `sheet.tsx` existente), teclado numérico, snackbar, esqueleto, vazio,
  erro, banner offline.

**Navegação**
- `navegacao.ts` passa a ser a fonte única de destinos: barra inferior (5 itens), "Mais"
  (inclui Análise) e sidebar desktop (mesmos destinos). Rótulos do DS: "Início",
  "Recorrentes".
- Sheets como estado de UI no client (não rotas), abertos a partir de linhas, FAB e menus.
- ≥980px: sidebar mantida; coluna de conteúdo central; o mesmo componente de sheet
  renderiza como diálogo centrado.

**Desfazer (commit adiado)**
- Um gerenciador de ações pendentes no client: ao concluir uma ação desfazível, aplica a
  mudança de forma otimista no cache do TanStack Query, guarda o snapshot anterior e
  agenda o envio ao Route Handler existente para o fim do prazo do snackbar.
- "Desfazer" cancela o envio e restaura o snapshot. Uma nova ação desfazível, a troca de
  rota e `pagehide`/`visibilitychange=hidden` disparam o envio imediato da pendente
  (com `keepalive` no fechamento).
- Falha no envio → invalida as queries afetadas e mostra snackbar de erro (RF27).
- Uma ação pendente por vez; o snackbar mostra sempre a mais recente.

**Início e Transações** consomem `GET /api/dashboard/resumo` (totais por mês e período) e
`GET /api/transacoes` (lançamentos do mês); agrupamento, rótulos de vencimento e status
(`rotuloVenc`/`statusDe` do protótipo) são funções puras de apresentação.

**Análise** consome `GET /api/dashboard/resumo` e a lista de dívidas com status já
existente; mês mais apertado, sobra acumulada, alívio de dívidas e variação de gastos são
calculados em memória (mesmo padrão do ADR-029 do PRD). O ranking de contas reaproveita o
cálculo existente em `src/lib/queries/projecao.ts` (ADR-105).

**Casa · Categorias** usa `distribuicao.proximos_12` do resumo filtrado pelas categorias de
subtipo Casa.

**Remoções:** dashboard da spec 033 (cards de meses, pizza, tabela de histórico — seu
conteúdo migra para Início/Análise), `BarraSuperiorMobile`, diálogos de formulário e de
confirmação substituídos por sheets, `Toaster` do topo.

### Contratos (API / dados)

Nenhum contrato novo ou alterado. Uso dos existentes:

| Ação na UI | Endpoint existente | Payload |
|---|---|---|
| Confirmar pagamento/recebimento | `PATCH /api/transacoes/[id]` | `{ "valor": 286.4 }` (receita: `valor_liquido` quando aplicável) |
| Confirmar parcela com quitação | `POST /api/dividas/[id]/quitacao-antecipada` | `{ "valor": 1500, "estrategia": "manter_valor_parcela", "transacao_id": "…" }` |
| Quitar antecipadamente | `POST /api/dividas/[id]/quitacao-antecipada` | `{ "valor": 3000, "estrategia": "manter_quantidade_parcelas" }` |
| Salvar despesa / despesa da casa / aporte | `POST /api/transacoes/avulsas` | `{ "categoria_id": "…", "data": "2026-10-15", "valor": 89.9, "descricao": null, "pago": true }` |
| Excluir lançamento | `DELETE /api/transacoes/avulsas/[id]` ou `DELETE /api/transacoes/[id]` (gerado) | — |
| Gerar projeção | `POST /api/projecao` | `{ "meses": 3, "mes_inicial": "2026-11", "cenario": null }` |
| Pausar / essencial | `PATCH /api/regras/[id]`, `/api/dividas/[id]`, `/api/fontes-renda/[id]` | campos atuais (`ativo`, `essencial`) |
| Demais formulários | Route Handlers atuais de cada recurso | sem mudança |

**Dado local (não persistido no servidor):** `localStorage["guardadinho-tema"] =
"sistema" | "claro" | "escuro"`.

### Integrações externas

Nenhuma. Fontes (IBM Plex Sans, Source Serif 4) via `next/font` como hoje; ícones Lucide
via `lucide-react` (mesmo conjunto do `g-icon.js` do protótipo).

## Dependências

- PRD `.spec/prd.md` — ADR-017 (cenário efêmero), ADR-029 (indicadores em memória),
  ADR-048/049 (paleta, revisados aqui), ADR-105 (ranking), ADR-116/117 (resumo do
  dashboard), ADR-121/122 (sem configuração tributária), ADR-126 (Casa), ADR-128 (avulsas),
  ADR-130/135 (aporte, verba).
- Specs 011 (tokens que esta substitui), 023 (quitação antecipada), 033 (dashboard que o
  Início substitui), 035 (PWA, barra inferior — independente; a navegação mobile dela é
  refeita aqui), 036 (Casa), 037 (Investimentos).
- Artefatos em `design-system/` (fonte da verdade visual desta spec).
- Bibliotecas já instaladas: Tailwind v4, TanStack Query, react-hook-form + zod, Recharts,
  lucide-react, react-day-picker. Nenhuma dependência nova é necessária.

## Decisões técnicas (ADRs)

### ADR-001 — Tokens do DS v1.0 substituem os tokens da spec 011 (atende: RF01)
- **Contexto:** a spec 011 definiu tokens só de modo claro com nomes do protótipo antigo; o
  DS v1.0 traz escalas completas, papéis semânticos e modo escuro, com contraste anotado.
- **Decisão:** adotar `design-system/tokens/globals.css` como `src/app/globals.css` e
  migrar todos os usos para os papéis semânticos; componentes nunca usam escala direta.
- **Motivo:** uma fonte única de verdade alinhada ao DS. Descartados: manter os nomes da
  spec 011 como aliases (dois vocabulários convivendo); mapear só as cores (perde escala
  tipográfica, movimento e tema).
- **Consequências:** revisa ADR-048 (dark mode passa a estar no escopo) e ADR-049 do PRD.

### ADR-002 — Tema por dispositivo, seguindo o sistema por padrão (atende: RF02–RF04)
- **Contexto:** o DS define claro/escuro e o protótipo tem um seletor.
- **Decisão:** `data-theme` em `<html>`, preferência Sistema/Claro/Escuro em
  `localStorage`, aplicada por script inline antes da pintura.
- **Motivo:** sem migration nem leitura extra no servidor; sem flash. Descartados:
  preferência na conta Supabase (migration para benefício pequeno); só seguir o sistema
  (o usuário pediu o seletor via protótipo).
- **Consequências:** a preferência não acompanha o usuário entre dispositivos.

### ADR-003 — Início em agenda do mês (variação B), substituindo o dashboard da spec 033 (atende: RF13–RF18)
- **Contexto:** o protótipo traz três variações sem recomendação.
- **Decisão:** variação B; o conteúdo analítico do dashboard atual migra para a tela
  Análise (ADR-005).
- **Motivo:** escolha do usuário; concentra "quanto vai sobrar" e "o que pagar hoje" num
  só lugar. Descartadas: A (hero + cards), C (alertas), combinações.
- **Consequências:** revisa ADR-119 (dashboard da spec 033 deixa de existir como tela).

### ADR-004 — Desfazer por commit adiado no client (atende: RF24–RF28)
- **Contexto:** o DS exige Desfazer em toda ação reversível; reverter no servidor (desmarcar
  pago, restaurar excluído, reverter quitação) exigiria endpoints e uma RPC de snapshot
  para as parcelas da dívida.
- **Decisão:** aplicar otimista, adiar o envio por 5 s; Desfazer cancela o envio; envio
  imediato em nova ação, troca de rota ou saída do app.
- **Motivo:** cobre todas as ações sem endpoint, RPC ou migration. Descartados: operação
  inversa no servidor (custo alto, sobretudo na quitação); híbrido (dois mecanismos).
- **Consequências:** se o navegador matar o app sem `pagehide`, a ação pode se perder; o
  resultado do servidor (ex.: contagem da projeção) só aparece após o prazo (RF28).

### ADR-005 — Nova tela Análise acessível pelo "Mais" (atende: RF55–RF62)
- **Contexto:** o Início B não comporta os gráficos e a tabela do dashboard atual, e o
  objetivo do produto é controle e previsão.
- **Decisão:** rota própria `/analise` com os blocos herdados e quatro insights novos,
  todos calculados em memória sobre o resumo e as dívidas já lidos.
- **Motivo:** preserva a análise sem poluir o Início e sem nova query. Descartados:
  remover as análises; empilhá-las abaixo do Início.
- **Consequências:** pizza deixa de existir (regra do DS: barras horizontais); revisa
  ADR-106 do PRD na forma (mantém teto de 6 e paleta categórica).

### ADR-006 — Sheets substituem diálogos e tabelas no mobile (atende: RF20–RF23, RF36, RF40–RF44, RF52)
- **Contexto:** princípio "Uma ação, um lugar": confirmar à esquerda, valor à direita;
  editar/pausar/excluir no detalhe.
- **Decisão:** detalhe e confirmação em bottom sheet; formulários em sheet de tela cheia;
  listas em linhas do DS. Exclusão confirma dentro do sheet.
- **Motivo:** alcance do polegar e leitura sem rolagem lateral. Descartados: manter
  diálogos centrados; manter tabelas responsivas.
- **Consequências:** as tabelas TanStack Table das listas CRUD deixam de ser usadas
  nessas telas.

### ADR-007 — Teclado numérico próprio nos sheets de valor (atende: RF21, RF36, RF44)
- **Contexto:** princípio "O teclado não esconde nada".
- **Decisão:** teclado 1–9/00/0/apagar no sheet de confirmar, quitar e despesa, com
  entrada em centavos; texto usa teclado do sistema com `interactive-widget=
  resizes-content`.
- **Motivo:** o valor e a ação ficam sempre visíveis, sem salto de layout. Descartado:
  `inputmode=decimal` (teclado do sistema cobre o botão e varia por dispositivo).
- **Consequências:** o campo de valor precisa ser acessível por leitor de tela e por
  teclado físico no desktop.

### ADR-008 — Desktop mantém sidebar e reutiliza as telas novas (atende: RF12)
- **Contexto:** o DS é só mobile; o usuário deixou o redesenho de desktop fora do escopo.
- **Decisão:** sidebar com novos tokens e destinos; conteúdo em coluna central; sheets
  viram diálogos centrados.
- **Motivo:** um único código por tela. Descartado: congelar as telas atuais no desktop
  (duas versões de cada tela).
- **Consequências:** o desktop fica funcional, mas sem aproveitar a largura.

### ADR-009 — Regra de negócio vigente prevalece sobre o protótipo (atende: RF43, RF51)
- **Contexto:** o protótipo mostra decomposição tributária na fonte e gasto real da verba.
- **Decisão:** seguir ADR-121/122 e ADR-135 do PRD; não exibir esses dados.
- **Motivo:** esta spec é só de apresentação. Descartado: reintroduzir cálculo tributário
  ou rastreio de gasto (exigiria nova spec de regra de negócio).

## Riscos e trade-offs

- Perda de ação pendente se o app for morto sem evento de saída → envio imediato em
  `pagehide`/`visibilitychange` com `keepalive`; prazo curto (5 s).
- Refatoração ampla sem testes automatizados (PRD, Restrições) → execução em fases, cada
  uma com lint + type-check e verificação manual dos critérios da fase.
- Regressão de cálculos ao mover o dashboard → nenhuma query/regra muda; Análise e Início
  só leem `GET /api/dashboard/resumo`; revisão com a skill `projecao-financeira`.
- Contraste do tema escuro em componentes antigos (Compras, Simulador, Auditoria) →
  migração obrigatória para papéis semânticos em toda a base (RF01).
- Desktop menos aproveitado → aceito (ADR-008).

## Critérios de aceitação

- [ ] (RF01) Nenhum componente usa os tokens antigos da spec 011 nem hex literal de cor.
- [ ] (RF02, RF03) Sem preferência salva, o app segue o sistema; ao escolher Escuro no "Mais"
  e reabrir o app, ele abre escuro.
- [ ] (RF04) Ao recarregar no tema escuro, não há quadro branco antes do conteúdo.
- [ ] (RF07, RF09) Em 360–979px a barra inferior mostra os 5 itens; ao abrir Casa, "Mais" fica
  ativo.
- [ ] (RF08) O sheet "Mais" leva a Casa, Investimentos, Fontes, Análise, Categorias, Arquivo,
  Conta e às features ligadas, troca o tema e sai da conta.
- [ ] (RF10, RF11) Cada tela mostra o FAB indicado; com snackbar visível, o FAB não o cobre.
- [ ] (RF12) A partir de 980px a sidebar lista os mesmos destinos e os sheets abrem como
  diálogo centrado.
- [ ] (RF13–RF16) No mês atual o Início mostra saudação, faixa de meses, destaque com Receita/
  Despesas/A pagar e grupos Atrasadas, Hoje, Amanhã… e "Pagas e recebidas" recolhido.
- [ ] (RF18) Ao tocar um mês futuro sem projeção, aparece o vazio com "Gerar projeção", que
  abre o sheet iniciando naquele mês.
- [ ] (RF20–RF23) Tocar o check de uma conta a pagar abre o sheet com o previsto; digitar no
  teclado próprio altera o valor e mostra "acima/abaixo do previsto"; zerar desabilita o
  botão.
- [ ] (RF22) Numa parcela de dívida, ligar "Inclui quitação antecipada" mostra a estratégia e
  a prévia do novo plano; confirmar grava pagamento e quitação numa só chamada.
- [ ] (RF24–RF26) Após confirmar, a linha aparece paga na hora; "Desfazer" em até 5 s volta ao
  estado anterior e nada é gravado (verificado recarregando a página); sem desfazer, após
  5 s o pagamento está gravado.
- [ ] (RF26) Confirmar e trocar de tela imediatamente grava o pagamento.
- [ ] (RF27) Com a rede cortada após confirmar, ao fim do prazo a tela volta ao estado do
  servidor e aparece snackbar de erro.
- [ ] (RF28) Gerar 3 meses mostra o snackbar com Desfazer e, ao fim do prazo, a contagem de
  lançamentos gerados e os avisos de variáveis puladas.
- [ ] (RF29) Excluir lançamento pede confirmação dentro do sheet; nenhum `confirm()` do
  navegador aparece no app.
- [ ] (RF31–RF33) Transações filtra por chips com contagem, agrupa com totais e o menu oferece
  as três ações.
- [ ] (RF35) Gerar com "Simular salário desejado" PJ R$ 18.000 cria receitas com esse valor só
  nessa geração.
- [ ] (RF36–RF38) Lançar despesa de R$ 89,90 em Mercado, ontem, já paga, cria a avulsa com a data
  de ontem; sem categoria o botão fica desabilitado; "Outra" lista todas as categorias.
- [ ] (RF39) Com o teclado do sistema aberto na descrição, o botão "Salvar" fica visível.
- [ ] (RF40–RF44) Os detalhes de lançamento, dívida, recorrente e fonte mostram os campos e
  ações listados; o switch "Essencial na reserva" grava a mudança.
- [ ] (RF43) O detalhe de fonte não mostra Simples/INSS calculados.
- [ ] (RF45) Pausar uma dívida a remove da lista e oferece Desfazer; sem desfazer, ela aparece
  no Arquivo.
- [ ] (RF46–RF51) Dívidas, Recorrentes (com segmentado), Fontes, Casa (3 abas) e Investimentos
  exibem os blocos descritos, sem tabela.
- [ ] (RF52) Criar e editar dívida, recorrente, fonte, categoria, configuração e resgate
  funcionam em sheet de tela cheia com as mesmas validações de hoje.
- [ ] (RF53) Categorias, Arquivo, Conta, Gerenciar projeções e Editar receita em massa
  funcionam sem rolagem lateral em 360px.
- [ ] (RF54) Com as flags ligadas, Compras, Simulador e Auditoria funcionam nos dois temas.
- [ ] (RF55–RF62) A Análise mostra sobra mês a mês com leitura por toque, categorias em barras
  (máx. 6 + Outras), histórico em lista, ranking, mês mais apertado, sobra acumulada com
  aviso de meses sem projeção, alívio de dívidas e variação de gastos, todos os números
  também em texto.
- [ ] (RF63–RF65) Em rede lenta aparecem esqueletos; com erro, "Tentar de novo" recarrega; em
  modo avião, aparece o banner "Sem conexão".
- [ ] (RNF02, RNF04) Nenhum alvo interativo menor que 48×48px; nenhum campo abaixo de 16px.
- [ ] (RNF03) Verificação de contraste dos textos pequenos nos dois temas ≥ 4,5:1.
- [ ] (RNF06) Nenhuma tela autenticada rola na horizontal em 360px.
- [ ] (RNF10) `git diff` não contém mudanças em `supabase/`, `src/app/api/`, `src/lib/actions/`
  nem `src/lib/schemas/`.

## Plano de implementação

Cada fase termina com `npm run lint` + `npm run typecheck` e verificação manual dos
critérios correspondentes; pode ser executada isoladamente pelo `sdd-exec`.

**Fase 1 — Fundação**
1. Substituir `src/app/globals.css` pelos tokens do DS e migrar usos de tokens antigos.
2. Tema: atributo, script inline anti-flash, `themeColor` por esquema, viewport com
   `interactive-widget`.
3. Reescrever componentes base de `src/components/ui/` e criar os novos (segmentado, chip,
   check, badge, progresso, linhas, app bar, seletor de mês, FAB, sheet, teclado,
   esqueleto, vazio, erro, banner offline).
4. Snackbar inferior e gerenciador de ações pendentes (commit adiado); remover o toast do
   topo.

**Fase 2 — Navegação**
5. Barra inferior de 5 itens, sheet "Mais" com tema, FAB contextual; remover barra
   superior mobile; sidebar com novos destinos; coluna central no desktop.

**Fase 3 — Fluxos principais**
6. Linha de lançamento, sheet de confirmar (com quitação) e sheet de detalhe de lançamento.
7. Início (agenda B) e Transações (seletor de mês, chips, grupos, menu de ações).
8. Sheet Gerar projeção (com simulação de salário) e sheet de despesa/aporte.

**Fase 4 — Listas de domínio**
9. Dívidas (+ detalhe e quitar), Recorrentes (+ detalhe), Fontes (+ detalhe).
10. Casa (3 abas, ações da casa) e Investimentos (+ configurar, resgate).

**Fase 5 — Telas não prototipadas**
11. Formulários em sheet de tela cheia (dívida, recorrente, fonte, categoria, avulsa,
    configuração, resgate).
12. Categorias, Arquivo, Conta, Gerenciar projeções, Editar receita em massa.
13. Compras, Simulador e Auditoria: só tokens/componentes base/tema.

**Fase 6 — Análise e acabamento**
14. Tela Análise com blocos herdados e os quatro insights.
15. Remover componentes órfãos do dashboard antigo; varredura de contraste, alvos de
    toque e rolagem horizontal nos dois temas; estados de carregamento/erro/offline.

## Skills relacionadas

- `.agents/skills/arquitetura/` — onde ficam componentes, hooks e cálculos de apresentação;
  Route Handlers inalterados.
- `.agents/skills/convencoes/` — nomenclatura em português, mensagens ao usuário.
- `.agents/skills/projecao-financeira/` — conferir que Início/Análise não alteram a lógica
  de sobra, projeção e quitação.
- `.agents/skills/seguranca/` — nada de dado sensível no `localStorage` (só o tema); mutations
  continuam pelos Route Handlers com zod.
- `.agents/skills/tecnologias/nextjs/` — layout raiz, viewport, script inline de tema.
- `.agents/skills/tecnologias/tanstack/` — atualização otimista e rollback no cache.
- `.agents/skills/tecnologias/forms/` — formulários em sheet com react-hook-form + zod.
- `.agents/skills/tecnologias/recharts/` — sobra mês a mês e barras de categoria.
- `.agents/skills/tecnologias/pwa-serwist/` — garantir que nada da fase PWA regrida.

## Checklist de autorrevisão da spec

- [x] Nenhum marcador `[NECESSITA CLARIFICAÇÃO]` pendente.
- [x] Todo RF é observável, testável e usa um padrão EARS.
- [x] Todo RF rastreia a uma história de usuário; todo critério rastreia a um RF.
- [x] "Fora do escopo" está preenchido.
- [x] RNF são mensuráveis (sem termos vagos).
- [x] Critérios de aceitação são verificáveis.
- [x] Toda ADR tem motivo e alternativas descartadas.
- [x] A spec não contém código de produção (descreve o quê/porquê, não o como).
- [x] Sem complexidade não justificada (sem "pode vir a precisar").
